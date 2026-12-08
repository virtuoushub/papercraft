#!/usr/bin/env bash
# Read-only, best-effort snapshot for the dev container creation log.
export LC_ALL=C
workspace=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)

printf '\n=== Dev container disk diagnostics (%s) ===\n' "$(date -u +%FT%TZ)"
printf '\n--- Filesystem space and inodes ---\n'
df -hT -- / "$workspace" "$HOME" /tmp
df -i -- / "$workspace" "$HOME" /tmp

printf '\n--- Backing mounts ---\n'
if command -v findmnt >/dev/null; then
    for path in / "$workspace" "$HOME" /tmp; do
        printf '%s: ' "$path"
        findmnt -n -o TARGET,SOURCE,FSTYPE --target "$path"
    done
fi

printf '\n--- Largest visible directories (no crossing filesystems) ---\n'
for path in / "$(dirname -- "$workspace")" "$HOME" /var; do
    printf '\n%s (up to 30 seconds; unreadable paths omitted):\n' "$path"
    timeout 30s du -x -B1 -d1 -- "$path" 2>/dev/null | sort -n | tail -12 | numfmt --to=iec-i --suffix=B --field=1
    if (( PIPESTATUS[0] != 0 )); then
        printf 'Scan incomplete (unreadable paths or timeout).\n'
    fi
done

printf '\n--- Docker storage ---\n'
if command -v docker >/dev/null; then
    timeout 15s docker system df || printf 'Docker storage accounting unavailable.\n'
else
    printf 'Docker CLI unavailable inside this container.\n'
fi
printf '\nFilesystem usage (df) can include data outside this container’s view (du).\n'
exit 0
