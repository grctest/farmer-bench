# Stage 5 — Repeatability

**Claim under test:** repeat corn → soybean → corn twice; missing or out-of-order
history fails non-destructively and invariants hold at every hand-off.

**Result: Not verifiable.** Source structure supports the claim (bounded, keyed,
idempotent writes plus a fail-closed invariant gate), but no two-cycle runtime run was
performed and no fixed-seed dispatcher probe was authorized. A source-only audit may
establish a defect or an impossibility; it cannot claim runtime success.

Evidence class: **source-verified** for the structural statements, **not re-probed**
for runtime behavior.

## End-to-end trace

| Gate | What was checked | Source symbol | Evidence |
|---|---|---|---|
| Exposed | The repeated cycle uses only the registered `plant_field` and `harvest_field` work-order tools plus reads; no special "reset rotation" tool exists or is needed. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry.ts#providerVisibleTools` | source-verified |
| Reachable | Each cycle re-enters through `availableToolsForState` with no one-shot flag; work orders queue when capacity/seed/cash are short and expose actionable recovery codes. | `src/farmbench/tools/registry.ts#availableToolsForState`; `registry-work-order-planting.ts#createPlantingWorkOrder`; `registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified |
| Executed | Harvest completion writes history through `withHarvestHistoryOncePerCropYear` (whole-field) or `mirrorHarvestZoneHistories` (zoned), both bounded to four seasons. Replay of a completion with the same `(cropId, yearIndex)` updates the existing row rather than appending. | `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear`; `src/farmbench/engine/field-history.ts#withFieldHistory`, `#withFieldZoneHistories` | source-verified |
| Effective | Each hand-off reads the persisted series: the corn→soybean break clears the corn streak (`consecutiveCornSeasons`), the soybean→corn successor gets the legume establishment credit (`legumePredecessorQualityCredit`), and the soybean N credit is banked into soil. The sequence logic is length-independent and works for any number of cycles. | `src/farmbench/engine/yield.ts#consecutiveCornSeasons`; `src/farmbench/engine/field-history.ts#plantingRotationQuality`, `#legumePredecessorQualityCredit`; `crop-completion-harvest.ts` legume credit | source-verified |
| Observable / recoverable | Every cycle's result is visible in `get_field_status.fieldHistory` (last four rows) and in the nutrient-advice read; a missing or duplicate year is refused at the tool/invariant boundary with a specific error and unchanged state. | `src/farmbench/tools/registry/observability.ts` field view; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Settled / durable | `advanceClock` rolls day 365 into the next `yearIndex` without clearing `fieldHistory`; the four-row bound keeps two full corn-soybean cycles representable. The invariant gate rejects length > 4, duplicate/out-of-order years, non-finite yields and empty crop ids. | `src/farmbench/engine/clock.ts#advanceClock`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Repeatable / economical | **Not verified.** No two-cycle run, no fixed-seed probe; the source only establishes that the path is repeatable and fail-closed, not that a 365-day run reaches terminal state without harness faults or that the cycle pays. | — | not re-probed |

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| History bounded and idempotent across cycles | `field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `#withFieldZoneHistories` | source-verified |
| Year boundary preserves history | `clock.ts#advanceClock` (fields untouched) | source-verified |
| Malformed history fails closed | `state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Corn streak clears on soybean | `yield.ts#consecutiveCornSeasons` | source-verified |
| Two full cycles observed at runtime | — | **not re-probed** |

## Note on RS-A's effect on this stage

Because the default zoned harvest path bypasses the continuous-corn ladder
(stage 2, RS-A), a repeated corn→soybean→corn sequence on a standard `realism_v1`
field would not demonstrate the documented 5/10/15% release-on-soybean behavior at
harvest; it would demonstrate the separate compounded rotation multiplier in
agronomy's `managementQuality`. This is a source-derived consequence, not a run.
