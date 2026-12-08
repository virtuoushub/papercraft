#!/usr/bin/env bash
# Optional read-only diagnostics for paths inaccessible to the container user.
export LC_ALL=C
if (( EUID != 0 )); then
    printf 'Run with: sudo bash .devcontainer/disk-diagnostics-root.sh\n' >&2
    exit 1
fi

printf '\n=== Root disk diagnostics (container only) ===\n'
df -hT -- / /workspaces /tmp

printf '\n--- Largest directories visible to root ---\n'
for path in / /workspaces /var/lib /var/log /root; do
    [[ -d "$path" ]] || continue
    printf '\n%s (up to 30 seconds):\n' "$path"
    timeout 30s du -x -B1 -d1 -- "$path" | sort -n | tail -15 | numfmt --to=iec-i --suffix=B --field=1
    if (( PIPESTATUS[0] != 0 )); then
        printf 'Scan incomplete.\n'
    fi
done

printf '\n--- Open files with no directory entry ---\n'
if command -v lsof >/dev/null; then
    timeout 15s lsof -nP +L1 | awk 'NR <= 30 { print } END { if (NR > 30) print "Output truncated after 30 lines." }'
    case "${PIPESTATUS[0]}" in
        1) printf 'lsof found no matches or could not complete the scan.\n' ;;
        0) ;;
        *) printf 'lsof scan failed or timed out.\n' ;;
    esac
else
    printf 'lsof is not installed.\n'
fi
printf '\nContainer root cannot inspect storage that the Codespaces host does not mount into the container.\n'
