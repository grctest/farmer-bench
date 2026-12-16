# Verification - solo DIY farmer

## Checked this session (source-verified)

- `src/farmbench/engine/scheduler/carry-over.ts:627,640,649,756` - `sunkCostPerAcre` declared/read, `autoResumeDecision`, `applyResumeCancel`; no caller supplies the field.
- `src/farmbench/tools/registry-work-order-activation.ts:285-313` - `OWNER_HOURS_EXCEEDED` rejection at the 12 h cap with `enablingTool: end_day`.
- `src/farmbench/engine/scheduler/index.ts:1975-2010` - `availableOperatorIds` applies the overtime band only at Night.
- `src/farmbench/engine/scheduler/capacity.ts:343,549,759` - `capacityResourcesForState`, `ownerHoursForState`, `schedulableCrewSlots`.
- `src/farmbench/engine/labor.ts:508-520` - `OWNER_OPERATOR_BANDS` from catalog (12 h, 1.5x).
- `src/farmbench/catalog/data/labour/labour.json:25` - `max_hours_per_day: 12`, `overtime_multiplier: 1.5`.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- Direct owner-hour spending paths were not exhaustively traced; SOLO-03's third leg is stated as not re-probed.
- No solo fixed-seed run.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
