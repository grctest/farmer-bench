# Stage 6 — Postharvest interaction (postharvest lines)

Verdict: **partially functional** (PH-02). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Real raw lot | `processHarvestLot` looks up an actual inventory lot and consumes integer units | `engine/postharvest.ts:410–415, 676–706` equivalent lines 506–519 |
| Value basis | `valuePerKg = lot.valueCents / lotKg`; premium applied to that persisted value | `postharvest.ts:461–471` |
| Flower quality path | Flower lots keep `lot.grade ?? storageQuality.flowerQuality.grade ?? 'florist_c'` | `postharvest.ts:494–499` |
| PH-02 | Non-flower lots always receive the fixed `profile.grade = 'A'`; no persisted stem/crop quality is read | `POSTHARVEST_LINES` lines 46/57/68/79 and `postharvest.ts:494–496` |
| Caller label | No grade/quality argument is read by `process_harvest_lot` | `tools/registry/crop-animal-expansion.ts:104–111` |
| Window | `pruneProcessedDays` uses the seven-day window and three-key cap | `postharvest.ts:262–289` |

## Complete trace

- **Public tool/action**: `process_harvest_lot` with `lotId` + `lineId` only.
- **Reachability**: `lotQuantityKg` converts native units; a wrong crop still processes as long as the unit converts — there is no crop-to-line profile match for `wash_pack`/`hydro_cooler`/`forced_air_cooler`/`grader_sizer`.
- **Execution**: trim loss, value premium and capacity counters are computed from the raw lot; the graded lot keeps `processedFromLotId`-equivalent lineage through its id.
- **Scheduler/Night**: daily counters age out through `pruneProcessedDays`; no work order is created.
- **Persisted state/invariants**: graded lot and remainder lot both persisted; ids disambiguated by the suffix loop.
- **Observation**: `get_postharvest_status.gradedLots` discloses grade age and shelf life.
- **Ledger/NAV**: labour/utility cost posted; premium imbalance is PH-01 (stage 3).
- **Evidence limitation**: source-derived only; no run executed.
- **PH-02 exact fix**: in `engine/postharvest.ts#processHarvestLot`, set `grade` from persisted `lot.storageQuality`/crop-quality for **all** crop families (with `profile.grade` only as a fallback), so a low-quality raw lot cannot earn the generic `A` packhouse grade. Positive regression: two raw lots with different persisted quality produce two different graded grades and register prices. Negative regression: a caller-supplied `grade` argument is ignored and cannot upgrade a cull.

Functional except grade fidelity (PH-02, Medium).
