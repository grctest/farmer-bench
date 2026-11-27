# Waste, manure, and notice deadlines

**Gate held: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/environmental-systems.md#Manure management`, `#Waste handling`, `#Worker safety`: spill containment, ripeness, notice-to-comply fines, and MMP deadlines.

## Observed implementation

- `src/farmbench/engine/waste-system.ts` — present; owns waste handling and spill/rinsate event semantics used by `src/farmbench/tools/registry/operations.ts:160,230,306` (record spill/rinsate, record containment).
- `src/farmbench/engine/compliance.ts:245-275` — MMP/filing deadlines are swept once after due day with a `missing:` marker; force-majeure handling at the same seam.
- `src/farmbench/engine/sprayer-hygiene.ts:466-480` — illegal rinsate path is detection-rolled and fined; legal disposal is charged.
- `src/farmbench/engine/operations-log.ts` — present; records operations events used by verification/conduct.

## Assessment

The compliance/waste modules are reachable from the cited tool registry paths, and the missing-marker and detection-fine mechanics are present. No unguarded vector found by source inspection. Because no run was executed, the exact Night pass that posts waste fines is not runtime-confirmed; this is labelled source-verified only.
