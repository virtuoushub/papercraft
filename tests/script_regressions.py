"""Regression checks for the papercraft CLI scripts (requires NumPy and Pillow).

Run with: python -B -m unittest discover -s tests -p script_regressions.py
"""

import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from threading import Thread
from unittest.mock import call, patch
from urllib.error import HTTPError
from urllib.request import urlopen

from PIL import Image

SCRIPTS = Path(__file__).resolve().parents[1] / 'skills' / 'papercraft' / 'scripts'
sys.path.insert(0, str(SCRIPTS))

import browser
import capture
import paper_textures

from scripts import validate


class ScriptRegressions(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name).resolve()

    def run_script(self, script, *args, check=True):
        return subprocess.run(
            [sys.executable, '-I', '-B', str(SCRIPTS / script), *args],
            cwd=self.folder, text=True, capture_output=True, check=check,
        )

    def make_image(self, name, colour):
        Image.new('RGB', (96, 64), colour).save(self.folder / name)

    def test_validate_prefers_python_environment_tools_without_activation(self):
        scripts = self.folder / 'venv-scripts'
        skill = Path('skills/papercraft')
        root = SCRIPTS.parents[2]
        with (
            patch('sysconfig.get_path', return_value=str(scripts)),
            patch('shutil.which', side_effect=lambda tool, *, path: str(Path(path) / tool)),
            patch.object(validate.subprocess, 'run', return_value=subprocess.CompletedProcess([], 0)) as run,
        ):
            self.assertEqual(validate.main(), 0)
        self.assertEqual(run.call_args_list, [
            call([str(scripts / 'skills-ref'), 'validate', str(skill)], cwd=root, check=False),
            call([str(scripts / 'ruff'), 'check', '.'], cwd=root, check=False),
            call(['mise', 'exec', '--locked', '--', 'pnpm', 'run', 'check:js'], cwd=root, check=False),
        ])

    def test_validate_reports_failure_without_skipping_other_checks(self):
        for failing_check in (0, 1, 2):
            with self.subTest(failing_check=failing_check), patch.object(
                validate.subprocess, 'run',
                side_effect=[subprocess.CompletedProcess([], int(i == failing_check)) for i in range(3)],
            ) as run:
                self.assertEqual(validate.main(), 1)
                self.assertEqual(run.call_count, 3)
                self.assertEqual(run.call_args.args[0], ['mise', 'exec', '--locked', '--', 'pnpm', 'run', 'check:js'])

    def test_browser_video_probe_and_decode_reject_failed_processes(self):
        probe_ok = subprocess.CompletedProcess(['ffprobe'], 0, stdout='640,360\n')
        probe_fail = subprocess.CompletedProcess(['ffprobe'], 1, stdout='', stderr='missing input')
        decode_fail = subprocess.CompletedProcess(['ffmpeg'], 1, stdout=b'', stderr=b'decode error')
        cases = [(probe_fail,), (probe_ok, decode_fail)]
        for replies in cases:
            with self.subTest(tool=replies[-1].args[0]):
                results = iter(replies)

                def run(_args, *, check=False, results=results, **_kwargs):
                    result = next(results)
                    if check:
                        result.check_returncode()
                    return result

                with patch.object(browser.subprocess, 'run', side_effect=run), self.assertRaises(subprocess.CalledProcessError) as error:
                    browser.video_frames(str(self.folder / 'clip.mp4'))
                self.assertEqual(error.exception.cmd, replies[-1].args)
                self.assertEqual(error.exception.stderr, replies[-1].stderr)

    def test_saltpan_preview_serves_example_but_not_other_repository_files(self):
        from scripts import serve_saltpan

        with serve_saltpan.create_server(0) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            url = f'http://127.0.0.1:{server.server_port}'
            try:
                with urlopen(f'{url}/?size=960x540', timeout=5) as response:
                    self.assertTrue(response.url.endswith('/examples/saltpan-listening-post/?size=960x540'))
                    self.assertIn(b'<title>Saltpan Listening Post</title>', response.read())
                with urlopen(f'{url}/examples/saltpan-listening-post/scene.js?test', timeout=5) as response:
                    self.assertIn(b'createHarness', response.read())
                for path in ('/.git/config', '/README.md', '/node_modules/', '/examples/saltpan-listening-post/%2e%2e/%2e%2e/README.md'):
                    with self.subTest(path=path), self.assertRaises(HTTPError) as error:
                        urlopen(url + path, timeout=5)
                    with error.exception as response:
                        self.assertEqual(response.code, 404)
            finally:
                server.shutdown()
                worker.join(timeout=5)

    def test_ab_sheet_revealed_key_and_detail_row(self):
        self.make_image('ref.png', '#FFFFFF')
        self.make_image('candidate.png', '#FF0000')
        result = self.run_script('ab_sheet.py', '--ref', 'ref.png', 'candidate.png', '--out', 'sheet.png',
                                 '--key', 'key.json', '--seed', '17', '--reveal', '--crop', '0,0,48,32')
        with Image.open(self.folder / 'sheet.png') as sheet:
            self.assertIn(f'(2 panels, 1 detail rows, {sheet.width}x{sheet.height}) and key key.json', result.stdout)
        key = json.loads((self.folder / 'key.json').read_text())
        expected_order = [
            {'label': label, 'file': str(self.folder / name), 'role': role,
             'sha256': hashlib.sha256((self.folder / name).read_bytes()).hexdigest()}
            for label, name, role in [('REF ref', 'ref.png', 'reference'), ('candidate', 'candidate.png', 'candidate')]
        ]
        self.assertEqual(key, {
            'sheet': str(self.folder / 'sheet.png'), 'blind': False, 'seed': 17, 'reference': 'REF ref',
            'labels': {entry['label']: entry['file'] for entry in expected_order}, 'order': expected_order,
            'panelHeight': 64, 'crops': [[0, 0, 0.5, 0.5]],
        })

    def test_ab_sheet_invalid_crop_preserves_quoted_input(self):
        self.make_image('a.png', '#FFFFFF')
        self.make_image('b.png', '#FF0000')
        result = self.run_script('ab_sheet.py', 'a.png', 'b.png', '--out', 'sheet.png', '--crop', 'oops', check=False)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(result.stderr, "ab_sheet.py: --crop needs X,Y,W,H (fractions 0..1 or pixels), got 'oops'\n")

    def test_measure_report_and_json(self):
        self.make_image('frame.png', '#FFFFFF')
        self.make_image('target.png', '#000000')
        args = ('frame.png', '--target', 'target.png', '--crop', '1,2,48,32', '--width', '96', '--bands', '3', '--k', '1')
        result = self.run_script('measure.py', *args, '--json', 'report.json')
        lines = result.stdout.splitlines()
        self.assertEqual(lines[0], '== frame.png[1,2,48x32]  48x32 (measured at 81x54)  target: target.png')
        self.assertIn('   note: upscaled x1.69; tooth and sharpness read low on small images', lines)
        self.assertIn('   blur per band, top->bottom (px at 81 wide): -- -- --', lines)
        self.assertIn('   edge energy per band, top->bottom (% of max): 0 0 0', lines)
        self.assertIn('   palette: #FFFFFF 100%', lines)
        self.assertIn('   palette vs target (CIEDE2000): #FFFFFF->#000000 100.0', lines)
        self.assertIn('   target colours missing here: #000000 (100%, nearest #FFFFFF dE 100.0)', lines)
        report = json.loads((self.folder / 'report.json').read_text())
        self.assertEqual(report['tool'], 'measure.py')
        self.assertEqual(report['target']['file'], 'target.png')
        self.assertIsNone(report['targetPalette'])
        frame, = report['results']
        self.assertEqual(frame['file'], 'frame.png[1,2,48x32]')
        self.assertEqual(frame['size'], [48, 32])
        self.assertEqual(frame['workSize'], [81, 54])
        self.assertEqual(frame['paletteMatch']['paletteDE'], 100)
        self.assertTrue(frame['checks'])
        for row in frame['checks']:
            self.assertNotIn('fmt', row)
        compact = self.run_script('measure.py', *args, '--compact').stdout.splitlines()
        self.assertEqual(compact[1].split()[-1], 'target')
        self.assertEqual(compact[2].split()[-1], str(sum(row['status'] == 'WARN' for row in frame['checks'])))

    def test_measure_reads_palette_and_ranges_files(self):
        self.make_image('frame.png', '#FFFFFF')
        (self.folder / 'palette.json').write_text('["#FFFFFF"]', encoding='utf-8')
        (self.folder / 'ranges.json').write_text('{"ranges": {"lumaP50": {"min": 0.5}}}', encoding='utf-8')
        result = self.run_script('measure.py', 'frame.png', '--width', '96', '--k', '1', '--palette', 'palette.json',
                                 '--ranges', 'ranges.json', '--json', '-')
        report = json.loads(result.stdout)
        self.assertEqual(report['ranges']['lumaP50']['min'], 0.5)
        self.assertEqual(report['targetPalette'][0]['hex'], '#FFFFFF')
        self.assertEqual(report['results'][0]['paletteMatch']['paletteDE'], 0)

    def test_capture_probe_handles_failed_commands_and_invalid_metadata(self):
        mp4 = self.folder / 'clip.mp4'
        mp4.touch()
        with patch.object(capture.shutil, 'which', return_value='ffprobe'), patch.object(capture.subprocess, 'run') as run:
            for code, output in [(1, '{}'), (0, 'bad JSON'), (0, '[]'), (0, '{"format": {"size": null}}')]:
                with self.subTest(code=code, output=output):
                    run.return_value = subprocess.CompletedProcess([], code, stdout=output)
                    self.assertIsNone(capture.probe_mp4(mp4))
            run.return_value = subprocess.CompletedProcess([], 0, stdout='{"format": {"duration": "1.5", "size": "42"}}')
            self.assertEqual(capture.probe_mp4(mp4), {'video': None, 'audio': None, 'duration': 1.5, 'size': 42})
            with (
                patch.object(capture.json, 'loads', side_effect=RuntimeError('unexpected parser error')),
                self.assertRaisesRegex(RuntimeError, 'unexpected parser error'),
            ):
                capture.probe_mp4(mp4)

    def test_texture_font_falls_back_for_older_pillow(self):
        with patch.object(paper_textures.ImageFont, 'load_default', side_effect=[TypeError, 'bitmap font']) as load:
            self.assertEqual(paper_textures.font(15), 'bitmap font')
            load.assert_called_with()

    def test_texture_maps_and_metadata_in_both_sampling_branches(self):
        for stock, colour, texel_px in [('watercolour', '#F5F1E7', '0.2'), ('corrugated', '#BE966A', '1.3')]:
            with self.subTest(stock=stock):
                self.run_script('paper_textures.py', '--preset', stock, '--size', '256', '--seed', '7',
                                '--texel-px', texel_px, '--out', stock, '--preview', '--rgba', '--directx')
                prefix = self.folder / stock / f'{stock}_7'
                meta = json.loads(prefix.with_suffix('.json').read_text())
                self.assertEqual(meta['preset'], stock)
                self.assertEqual(meta['seed'], 7)
                self.assertEqual(meta['size'], 256)
                self.assertEqual(meta['color'], colour)
                self.assertEqual(meta['texel_px'], float(texel_px))
                self.assertEqual(meta['normal'], 'DirectX (green down)')
                self.assertAlmostEqual(meta['mean_tilt_deg'], 7 if stock == 'watercolour' else 6, delta=0.1)
                for suffix, mode, size in [('albedo_rgba', 'RGBA', (256, 256)), ('normal', 'RGB', (256, 256)),
                                           ('preview', 'RGB', (2072, 538))]:
                    with Image.open(prefix.with_name(f'{prefix.name}_{suffix}.png')) as image:
                        self.assertEqual((image.mode, image.size), (mode, size))

    def test_capture_ratio_sizes_are_even_integers(self):
        for ratio, expected in [('16:9', (1920, 1080)), ('9:16', (1080, 1920)), ('4:3', (1440, 1080)),
                                ('1081:1080', (1080, 1080)), ('1083:1080', (1084, 1080))]:
            with self.subTest(ratio=ratio):
                dimensions = capture.parse_size(ratio)
                self.assertEqual(dimensions, expected)
                self.assertEqual(tuple(type(n) for n in dimensions), (int, int))
