# Stage 4 — Delivery discipline

Persona question: feed integer kg from a real lot; trace sequential share allocation, hunger/thirst tiers, bunk-space intake discount, sorting waste and ration-switch penalties through Night; verify the 7-day transition and that a failed/repeated feed cannot consume the same lot twice.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=feed` (livestock.ts L97); `bunkCmPerHead`, `transitionDays`, `components`, `rationId`, `quantityKg` in provider schema (`input-schema-fallbacks.ts` V3/V6 keys). |
| Reachable | Pass | source-verified | Lot must be `unit:'kg'`, catalog feed or ration SKU, not quarantined, `quantityKg` a safe integer >0 and ≤ lot quantity (registry-livestock.ts L552-586). |
| Executed | Pass | source-verified | `feedLivestock` computes `evaluateRation`, hazard, bunk, sorting, and debits every named lot with integer shares (`registry-livestock.ts#feedLivestock` L846-916). |
| Effective | Pass | source-verified | `herdDiscipline` applies ration output, switch penalty, bunk discount, water sizing; `finalizeHerdTick` applies `gainMultiplier` to gain. Hunger/thirst tiers and sequential shares consume usable reserves in `livestock-reserves.ts` (L540-726) and `livestock-detail-tick.ts#advanceHerdDetail` for individual detail. |
| Observable / recoverable | Pass | source-verified | `herdRationProjection.switchPenalty` publishes `active`, `daysOnRation`, `daysLeft`, `endsYearIndex/endsDay`, `healthPenaltyPerDay` (observe-alerts.ts L4096-4113). Failures return specific codes (`INSUFFICIENT_INVENTORY`, `RATION_INCOMPLETE`, `FEED_HAZARD_REFUSED`, `FEED_HOLD`) without debiting. |
| Settled / durable | Pass | source-verified | Debits and credits applied once per call; dispatcher commits after invariant check (dispatcher.ts L1620). |
| Repeatable / economical | Pass | source-verified | Integer/debit guards; dispatcher idempotency keyed on `callId` + canonical hash of tool/args/phase/round (`lat.md/tools.md#Dispatcher sessions`). |

## Full trace

- **Public tool/action + schema:** `manage_livestock action=feed` with `components`, `rationId`, `quantityKg`, `phase`, `transitionDays`, `bunkCmPerHead`, `moldRisk`.
- **Registration/availability predicate:** `livestockToolEntries` entry 81, gated on `state.livestock.length > 0` + `prerequisite: 'livestock'`.
- **Handler:** `feedLivestock` (registry-livestock.ts L513).
- **Engine mutation/detail:**
  - **Sequential shares** — `allocateProportionalShares` (livestock-reserves.ts L540) is authority; `allocateSequentialShares` is a deprecated alias (L575), and `rollupCohortsHungerThirst` (L696) is called from `livestock-cohorts.ts#...` L1985 on the individual path. Shares are proportional to per-head need, so no id-order preference.
  - **Hunger/thirst tiers** — `hungerTierForShare`/`thirstTierForShare` (L462/L472), rolled by `tierHeadsNutrition`/`rollupCohortNutritionFlags` (L578/L593).
  - **Bunk-space intake discount** — `assessBunkSpace` (`livestock-ration.ts#assessBunkSpace` L731) records `bunkCmPerHead` on the feedLot seam (registry-livestock.ts L980-982); `herdDiscipline` multiplies `gainMultiplier *= 1 - bunk.intakeDiscount` and `yieldMultiplier *= 1 - bunk.intakeDiscount/2` (husbandry L509-521). **Resolved since prior audit (RF-07):** `assessBunkSpace` has a live consumer; `sizeWater` acts through `sizingShare` plus a separate flat trough penalty.
  - **Sorting waste** — `sortingWastePct` (livestock-ration.ts L763), `creditedKg = quantityKg × (1 - sortingWaste)` (registry-livestock.ts L822-828).
  - **Ration-switch penalty** — `RATION_TRANSITION_DAYS = 7` (livestock-ration.ts L438); `rationSwitchPenalty` (L444) active for elapsed 0..6 days with `0.6` health/day. The feed handler stamps `lastRationChangeYearIndex/Day` only when `rationChanged && transitionDays < 7` (`abrupt`, registry-livestock.ts L696, L983-988). A declared ≥7-day transition is therefore penalty-free, matching the advertised behavior; an abrupt switch is penalized for seven days.
  - **Multi-lot debit (RF-01 resolved)** — `feedLivestock` splits the requested kg into integer shares across `components`, rejects any uncovered component lot with `INSUFFICIENT_INVENTORY` (registry-livestock.ts L858-891), and debits each index exactly once (L892-916). `consumedComponents` is returned (L1077).
- **Scheduler/Night caller:** `advanceHerdForTick` → `herdDiscipline` (tick.ts L855) → `finalizeHerdTick` (L1656-1660); individual-detail share tiering via `advanceHerdDetail` (`livestock-detail-tick.ts#advanceHerdDetail`).
- **Persisted state/invariants:** `feedLot` seam, inventory lots, `feedReserveKg/ValueCents`, `healthPct`; `assertStateInvariants` on commit/tick.
- **Observation/alert:** `herdRationProjection` switch card; discipline notices named in stage 2/3.
- **Ledger/NAV settlement:** consumed reserve value charged in `updateLivestock` (livestock.ts L285-293, L332-335); ledger unchanged for a clean feed (no cash movement at feed time), NAV shifts value from inventory to livestock reserve.
- **Exact source symbols:** `registry-livestock.ts#feedLivestock`, `livestock-ration.ts#rationSwitchPenalty`/`#assessBunkSpace`/`#sortingWastePct`/`#RATION_TRANSITION_DAYS`, `livestock-reserves.ts#allocateProportionalShares`/`#allocateSequentialShares`/`#hungerTierForShare`/`#thirstTierForShare`/`#rollupCohortsHungerThirst`, `livestock-husbandry.ts#herdDiscipline`, `livestock-tick.ts#finalizeHerdTick`.

**Stage verdict: fully functional** — all delivery levers are live and idempotent guards hold at source. **Evidence class: source-verified**; runtime not re-probed.
