# Stage 3 — In-memory round-trip

`src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid:1091-1130` restores byte-identical rasters and rejects a tampered checksum. `[SOURCE][RUNTIME]`

## Behavior

- Delegates to `io.ts#restoreGrid:80-131`: version check, fresh `allocFieldGrid`, per-layer length validation, `.set(data)`, dirty-bit restore, and a recomputed checksum that throws `RangeError('grid snapshot checksum mismatch')` on mismatch (`:127-129`). `[SOURCE]`
- Reuses an existing entry's `lodWarning`/`lodWarned`/`lastNightClosed` so a resumed run neither warns twice nor re-closes a day (`:1119-1121`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`restoreGrid` on a copy of the snapshot with `layers.moistureMm[0]` changed from 42 to 43 threw `grid snapshot checksum mismatch`. A clean restore into a fresh world produced `restoredEntryChecksum === record.checksum === 'abba862b'`.

## Verdict

PASS — byte fidelity and tamper rejection are both live and runtime-confirmed.
