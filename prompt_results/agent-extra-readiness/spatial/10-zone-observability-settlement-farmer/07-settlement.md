# Stage 7 — Settlement

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` reads the commit bit at `:74` and returns a strict no-op when already committed (`:75`). It applies the proportional field effect for committable ops (`:81-83`) and returns a `ZONE_COMPLETE` event (`:84-90`). `[SOURCE]`

## The idempotency seam (F2)

`void commitZone;` at `:89` — the helper does not stamp the bit. The shipped caller `src/farmbench/engine/scheduler/index.ts:980-987` calls `commitZone(committed, zoneId)` separately at `:987`, so production settles exactly once. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- First call (no bit): `committed:true`, `event:'ZONE_COMPLETE'`.
- Second call (`committedZones:['Z-A']`): `committed:false`, `event:null`, identical state reference.
- After the first helper call, `order.committedZones` was still unset (`helperStampsBit:false`).

## Verdict

PASS on shipped scheduler behavior; MEDIUM finding F2 because a future direct caller could double-apply. Fix: stamp inside the helper and return the updated order.
