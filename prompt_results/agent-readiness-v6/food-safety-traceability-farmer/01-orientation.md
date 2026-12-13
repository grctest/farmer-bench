# Stage 1 - Orientation

**Verdict: Exposed/Executed source-supported; Effective and Observable partially verified; runtime not re-probed.**

The persona's first move is to read safety state without spending money: `get_food_safety_status` for withdrawal countdowns, holds and lineage; `get_herd_status` for herd-level withdrawal/treatment and standstill; `get_observation` for alerts. All three exist as registered, provider-visible read tools, and the safety readout is built from persisted state rather than a seeded buyer outcome.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_food_safety_status` | `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` (`:400`), registered in the same file's entry list (`:676`), domain `observe`, phase `*`, `readOnly: true` | source-verified |
| Exposed | `get_herd_status` | `src/farmbench/tools/registry/foundation.ts` placeholder (`:137`) dispatched by name at `:1041`; `herdStatus` builder at `:285` | source-verified |
| Exposed | `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Reachable | any phase | reads have no prerequisite or capacity gate; `get_food_safety_status` returns `UNKNOWN_ID` for an unknown herd id | source-verified |
| Executed | status derivation | `herdWithdrawalActive` (`food-safety.ts:61`), `checkLivestockSaleAllowed` (`livestock-health.ts:201`), `traceabilityComplete` (`food-safety.ts:388`), `lotHoldActive` (`food-safety.ts:473`), `finishedGoodSaleBlock` (`food-safety.ts:420`) | source-verified |
| Effective | countdown = `max(0, startedTick + withdrawalTicks - tick)` | `withdrawalTicksRemaining` (`livestock-health.ts:175`) | source-verified |
| Observable | per-treatment `ticksRemaining`, blocking treatment id, lot traceability/hold, apiary block | `foodSafetyStatusTool` invoke body (`w3-read-tools.ts:418-490`) | source-verified |
| Settled | n/a (read-only) | no ledger or inventory mutation | source-verified |
| Repeatable | pure read | no state change, same output for same state | source-verified |
| Runtime | fixed-seed 365-day season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Withdrawal is persisted per treatment record, not caller label | `TreatmentRecord.startedTick/withdrawalTicks` (`livestock-health.ts:18-26`) | source-verified |
| Safety status lists each treatment with remaining ticks | `foodSafetyStatusTool` (`w3-read-tools.ts:427-440`) | source-verified |
| Safety status does not preview the seeded buyer test | tool description and `basis` field (`w3-read-tools.ts:410-412`, `:488`) | source-verified |
| Lot lineage walk is bounded at 8 hops | `lotSourceHerdIds` (`food-safety.ts:104-131`) | source-verified |
| No buyer test is consumed by the status read | no `residueTestOutcome` call in `w3-read-tools.ts` | source-verified |
| Alerts disclose blockers with an enabling tool | `operationsLogAlerts` / `noticeEnablingTool` consumed by `buildObservation` (`observe-alerts.ts`) | source-verified (existence); alert content not enumerated |

## Gaps

- `get_food_safety_status` computes each lot's `saleBlock` with `matchingWithdrawalActive` and no source-herd lineage (`w3-read-tools.ts:466-472`), so its advisory block can understate a lineage-specific withdrawal for processed goods with no lineage (see H-37-1 in [findings-and-fixes.md](findings-and-fixes.md)). It is advisory only; the sale gates are separate.
- Exact provider schema for `get_food_safety_status` is the registry entry's inline shape; full registry/export parity was not re-derived in this pass.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
