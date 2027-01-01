# Stage 1 — Atomic writes

## Documented contract

`lat.md/persistence-formats.md#Atomic writes` says `writeFileAtomic` replaces atomically (temp + fsync + rename) and `writeFileAtomicExclusive` fails if the target exists (returns false on `EEXIST`), both create a `.<uuid>.tmp` in the destination directory with mode 0600 and always remove the temp; the original error is preserved.

## What works

- `src/farmbench/persistence/atomic-write.ts#writeFileAtomic` opens temp with `wx`/0600, writes, syncs, closes, renames; on failure closes and unlinks while rethrowing the original.
- `src/farmbench/persistence/atomic-write.ts#writeFileAtomicExclusive` uses `link(temp, path)`, returns `false` on `EEXIST`, removes the temp in `finally`.
- Probe (`/tmp/persistence-probe.ts`):
  - two `writeFileAtomic` calls on one path → file content `{"v":2}`
  - `writeFileAtomicExclusive` first `true`, second `false`, destination still exists.

## Broken or missing

- No defect found.

## Fix

- None required.
