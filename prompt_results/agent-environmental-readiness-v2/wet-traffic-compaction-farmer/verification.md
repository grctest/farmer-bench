# Verification - wet-traffic compaction

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime is marked **not re-probed**.

## What was verified (source-verified)

- `compactionUplift` is one bounded model (cap 0.25, wet threshold 0.85, lane halves) and prefers live WFPS when supplied - `soil-grading.ts:97-123`.
- Till and planting persist compaction into field state - `crop-operations.ts:1835-1837,1905`, `crop-completion.ts:1187-1210,1238`.
- Stamped implement weight wins over caller weight at planting - `crop-completion.ts:1173-1186`.
- Tillage, deep rip, rooting depth and Night freeze-thaw all relieve compaction - `crop-operations.ts:1795-1837`, `agronomy.ts:1521-1531`.
- Harvest settlement and grid infiltration read persisted compaction - `crop-completion-harvest.ts:699-733`, `spatial/kernels.ts:62-88`, `spatial/grid-tick.ts:716`.
- `get_field_status` discloses compaction, moisture, WFPS, trafficability and reason - `observe.ts:808-879`.
- Work windows refuse a pass on an untrafficable field - `registry-work-orders.ts:653-669`, `work-windows.ts:304-338`.

## What was NOT verified

- No 365-day run was executed; the economic magnitude is arithmetic from source constants (`compactionYieldFactor` floor 0.75, agronomy `0.2*compaction`, grid `0.5*compaction01`), not a measured NAV delta.
- No paired careful-vs-neglect lens was run.
- Rain-driven dynamic WFPS at an order boundary was reasoned from code, not observed.

## rg / grep queries used

- `compaction|compactionUplift|implementWeight|tyrePressure|trafficLane` under `src/farmbench/engine`
- `workWindowGateForOrder|workWindowGate\(|isTrafficable\(` under `src/farmbench`
- `soilGradingQualityFactor|compactionYieldFactor|deepCompactionCarryover` under `src/farmbench`
- `compaction|infiltration` under `src/farmbench/engine/spatial`
- `get_field_status` under `src/farmbench`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 20+ citations across stages |
| committed-artifact | `lat.md/scoring.md`, `lat.md/crops.md`, `lat.md/spatial-internals.md`, `lat.md/tests/unit-engine.md` |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Conclusion

Stages 1, 2, 4, 5 are fully functional; stage 3 is partially functional because the wetness input at order time is static saturation rather than live WFPS (WTC-01). The loop is real and settled, with two Low tightening items.

## Enhancement pass

Re-verified from current source (read-only; no bash, tests or model provider executed; runtime not re-probed, seed 42 / current ruleset / "standard diversified farm" / 365 days unchanged):

- WTC-01: both writers still pass only `saturation` (`crop-operations.ts:1715-1718`, `crop-completion.ts:1187-1204`); `compactionUplift` prefers live WFPS (`soil-grading.ts:107`); harvest settlement passes `dynamicWaterFilledPoreSpace(field.soil)` (`crop-completion-harvest.ts:731`). Scope widened: the `+0.15` wet base at `crop-operations.ts:1719-1722` and `crop-completion.ts:1205-1210` is also static-saturation keyed. Corrected.
- WTC-02: `soilGradingQualityFactor` still adds a machine-free `wetUplift` (`soil-grading.ts:536-543`). Confirmed.
- WTC-03: gate still uses `field.trafficable || trafficOverride` (`registry-work-orders.ts:653-657`). Confirmed.

Could not be re-verified: the realised economic magnitude (no 365-day run). Stage documents 1-5 were re-read; no stage verdict or material claim is now demonstrably wrong, so they were left unchanged.

Queries used this pass: `compactionUplift`, `waterFilledPoreSpace`, `isTrafficable`, `field.trafficable`, `trafficOverride`, `soilGradingQualityFactor`, `dynamicWaterFilledPoreSpace` over `src/farmbench/engine` and `src/farmbench/tools`.

Evidence-class summary: source-verified 3 findings; committed-artifact 0; runtime-probed 0; historical 0.
