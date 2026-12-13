# Findings and fixes - weed-tool ladder and resistance

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 0 High, 1 Medium, 2 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| WR-01 | Medium | 3 | Multi-season resistance projection has no caller |
| WR-02 | Low | 5 | Persisted `WeedResistanceStamp` is not invariant-validated |
| WR-03 | Low | 6 | Efficacy cap at 0.5 vs hard block at 0.9 leaves a silent band |

## WR-01 - Multi-season resistance projection has no caller

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (1192-1225); `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (620-730).
- Why: the projection is the published multi-season calculator but nothing imports it; `fieldMoaResistance` calls `resistanceFactorAfterSpray` directly. The current implementation note claiming the projection reaches settlement via `fieldMoaResistance` is contradicted by source. The agent cannot see the compounding consequence of repeated same-mode use.
- Fix: publish it as an advisory block in `scout_field`/`get_field_status` with `settlementInput: false`, or delete it and correct the note.
- Positive regression: two same-mode passes -> the advisory trajectory is present, non-decreasing and starts at the settled factor.
- Negative regression: no settlement, ledger or invariant path consumes it.

## WR-02 - Persisted resistance stamp is unvalidated

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/crop-operations.ts` (149-164, 1684-1693).
- Why: `WeedResistanceStamp.factor` feeds cross-field uplift and resistance reads but no invariant checks its bounds.
- Fix: validate factor 0..1, streak as a non-negative safe integer, mode in the union and a valid year/day.
- Positive regression: factor 1.0/day 365 passes; 1.2 or NaN throws.
- Negative regression: an absent stamp remains a no-op.

## WR-03 - Silent 0.5..0.9 resistance band

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1669-1671); `src/farmbench/tools/registry/field-work-resistance.ts` (24).
- Why: efficacy saturates at resistance 0.5, but the spray is only blocked at 0.9; the intervening band has no cost and then a hard stop.
- Fix: document the cap beside the gate, publish the headroom, or derive the block threshold from the efficacy floor.
- Positive regression: at 0.7 scouting reports "efficacy capped, 0.2 to block".
- Negative regression: at 0 the factor is unchanged and no alert fires.
