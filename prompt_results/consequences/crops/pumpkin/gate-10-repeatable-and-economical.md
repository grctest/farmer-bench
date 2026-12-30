# Gate 10 — Repeatable and economical

Verdict: **Partially functional**.

A second pumpkin season is reachable through the normal clock; GDD, planting and harvest gates reset per stand, and field history/rotation penalties persist. Economic truth is weakened by the `fresh_pumpkin` premium bypass (F-02), the strict `no_contract` vs 0.8 harvest mismatch (F-03), and the shadow cost of free cool holding (F-16); none of these are harness faults.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Full grow cycle (`plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `hold_produce`, `sell_*`), `end_day`/`advance_one_day`. |
| Handler | `buildStartingState` seeds fields/zones; per-tick crop advance; harvest/sale as gates 1–9. |
| Engine mutation | New `cropStand` each season; `fieldHistory` retained (4 seasons); `rotationPenaltyForFieldZone` and `unharvestedCarryoverFitnessFactor` price history. |
| Scheduler / Night caller | `runTick` (day/phase) advances GDD, stress, holding decay and settlement; `autoResumeDecision` cancels paused work past the 21-day cap (`OVERDUE_AUTO_CANCEL_DAYS`). |
| Persisted state | `clock.yearIndex`, `fieldHistory`, `cropStand`, `inventory`, `ledger`, `lastClose`, `extendedSystems`. |
| Observation / alert | Season manifest, `get_crop_guide`, `get_field_status`; `get_validity_status`. |
| Recovery action | Replant/re-cool/sort from gate 7; year boundary clears the stand but not history. |
| Buyer / disposal gate | Same gates as gate 8. |
| Ledger / NAV settlement | `scoreFarmRun` at terminal; `computeNav` / `forcedLiquidationNav`; support cost is separate from operation cost. |
| Source symbols and evidence class | `engine/tick.ts#runTick`; `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `engine/scheduler/carry-over.ts#autoResumeDecision`; `engine/field-history.ts#rotationPenaltyForFieldZone` (source-verified). |

## Repeatability and economy observations

- **Second season:** no pumpkin-specific one-shot state blocks replanting; `plant_field` after a failed/mature stand is allowed with `replant` semantics.
- **Guard paths:** paused orders auto-cancel after 21 days; `harvestWindowBlock` is inert for pumpkin; paused harvests are functional.
- **Economics:** grade discounts and holding decay are integer-cent; `fresh_pumpkin` pays +1 c/lb on any lot; `CONTRACT_FALLBACK_FACTOR` (0.8) is booked at harvest for a strict crop that cannot sell on fallback; no cash mint observed except the re-grade path (F-01).

**Verdict: Partially functional.**
