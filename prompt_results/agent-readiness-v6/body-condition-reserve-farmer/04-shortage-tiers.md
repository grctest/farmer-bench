# Stage 4 — Shortage tiers (`allocateProportionalShares`, `hungerTierForShare`, `thirstTierForShare`, condition drift, production loss)

**Stage verdict: Partially functional.** Sequential/proportional allocation, hunger/thirst tiers, cohort/individual attribution and condition drift are implemented and live on the Night tick; production loss from real shortfalls is applied through `herdSufficiency` → `updateLivestock`. But the tier/affected-head facts never reach the agent's standard read surface (BC-02).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | Fail (observability) | No public tool returns `worstHunger`, `worstThirst`, `hungryHeads`, `thirstyHeads`, or `affectedHead`. The engine helpers `livestock-reserves.ts#herdDetailNutritionStatus` and `#nutritionShareAlerts` have **no live callers** (grep across `src`). |
| Reachable | Pass | Shortage math is reached on every tick through `herdSufficiency`/`settleMortality`; per-head roll-up is reached at Night only for `livestockDetail !== 'herd'` (`livestock.ts:591-627`). |
| Executed | Pass | `allocateProportionalShares` → `tierHeadsNutrition` → `rollupCohortNutritionFlags` → `rollupCohortsHungerThirst`; live caller `livestock-cohorts.ts#rollupCohortHungerThirst` from `livestock.ts:599`. |
| Effective | Pass | `feedSufficiency`/`waterSufficiency` from `herdSufficiency` scale product output once (`productionSufficiency = min(feed,water)` in `livestock.ts:267,317`), feed/water condition drift (`livestock-reserves.ts#conditionDrift`) and shortage mortality (`#dailyMortality`). |
| Observable / recoverable | Partial | Non-herd detail emits `HERD_HUNGER_THIRST` notice with `hungryHeads`/`thirstyHeads` in its message (`livestock.ts:615-625`); standard detail only sees reserve-cover alerts. No tier/affected-head field in `herdStatus` or observation (BC-02). |
| Settled / durable | Pass | Shortages do not post money directly; consumed feed value posts once via `finalizeHerdTick`; surviving head/value changes settle via `removeHeadAndValue`. |
| Repeatable / economical | Pass | Allocation is deterministic (sorted by `compareCodeUnits` on ids), no RNG, idempotent for a given state; repeated shortage cycles accumulate debt bounded in `settleMortality` (`:470-487`). |

## Complete trace

- **Public tool / action and exact schema (source-verified).** `get_herd_status(herd_id, detail, cursor, limit)` with `detail='cohort'|'individual'` paging capped at 25; `get_observation(...)`; `manage_livestock action=reserves|feed|water` (schema exposure gap BC-04 applies to the mutations).
- **Registration / availability predicate.** `foundationToolEntries` (`foundation.ts:1315`), `observeToolEntries`, `livestockToolEntries`; all single registrations in `TOOL_REGISTRY`.
- **Handler.** `herdStatus` (`foundation.ts:304-775`); `buildObservation` (`observe.ts:4013`); `manageLivestock` → `manageLivestockDepth` reserves branch.
- **Engine mutation / derivation (source-verified).**
  - `hungerTierForShare(feedShare)` (`livestock-reserves.ts:462-469`): `ok >= 1`, `hungry >= 0.5`, else `starving`; `thirstTierForShare` (`:472-479`): `ok >= 1`, `thirsty >= 0.5`, else `parched`.
  - `allocateProportionalShares(needs, usableFeed, usableWater)` (`:540-570`): deterministic id sort, herd-wide coverage fraction `min(1, usable/totalNeed)` applied to each head by need; `allocateSequentialShares` is a deprecated alias (`:575`).
  - `tierHeadsNutrition` (`:578-586`), `rollupCohortNutritionFlags` (`:593-637`) → `CohortNutritionFlags` with `hungryHeads`, `thirstyHeads`, `worstHunger`, `worstThirst`, `hungryIds`, `thirstyIds`, `feedShortfall`, `waterShortfall`.
  - `normalizeNeedsToTotals` (`:646-689`) keeps per-head totals bit-exact so shortfall booleans fire on the same tick.
  - `rollupCohortsHungerThirst` (`:696-727`) groups per-head shares by cohort; `livestock-cohorts.ts#rollupCohortHungerThirst` (`:1957-1986`) derives needs from `rationIntakeKgPerHead` and water/feed ratio.
  - `herdSufficiency` (`livestock-tick-helpers.ts:259-384`): computes per-tick feed sufficiency from pasture + usable reserve (including winter top-up) and water sufficiency from drinkable share.
  - `conditionDrift` (`livestock-reserves.ts:136-188`): feed shortfall subtracts up to 0.25, water up to 0.35, disease 0.2; healthDelta applied in `updateLivestock`.
  - `waterAvailabilityForHerd` (`livestock-tick-helpers.ts`, called from tick): freeze/quality/trough sizing decide the drinkable share; frozen water is retained physically but does not count toward sufficiency.
- **Scheduler / Night caller.** `createLivestockSystem` → `advanceHerdForTick` → `herdSufficiency` (every tick) and per-head roll-up at Night for non-herd detail (`livestock.ts:591-627`); notice `HERD_HUNGER_THIRST`.
- **Persisted state / invariants.** `herd.individuals[].feedShare/waterShare` (when detail seam exists), `tickConditionOffset`, `conditionScoreHistory`; `assertLivestock`/`assertHerdDepth` bound arrays; `assertStateInvariants` runs at Night close.
- **Observation / alert.** `reserveAlerts` cover/frozen alerts; `nutritionShareAlerts` (dead helper) would have published tier/affected-head alerts but is not wired; `HERD_HUNGER_THIRST` notice is the only live tier-count disclosure and only for detail runs.
- **Ledger / NAV settlement.** Consumed feed value → `feed`/`inventory` posting (`livestock-tick.ts:679-701`); condition/head loss flow into `livestockNavValueCents`; no separate "shortage" money posting.
- **Exact source symbols (source-verified).** `livestock-reserves.ts#hungerTierForShare|#thirstTierForShare|#allocateProportionalShares|#allocateSequentialShares|#tierHeadsNutrition|#rollupCohortNutritionFlags|#normalizeNeedsToTotals|#rollupCohortsHungerThirst|#herdDetailNutritionStatus|#nutritionShareAlerts|#conditionDrift`; `livestock-cohorts.ts#rollupCohortHungerThirst`; `livestock-tick-helpers.ts#herdSufficiency|#waterAvailabilityForHerd`; `livestock.ts:591-627` notice block.

## Standard vs. detail

| Detail | What the agent can see about shortage |
|---|---|
| `herd` (standard) | Reserve cover days, quality/freeze alerts, condition score and trend. **No** hunger/thirst tier or affected-head count (BC-02). |
| `cohort`/`individual` | Same base plus per-head table (paged at 25) and one Night `HERD_HUNGER_THIRST` notice with hungry/thirsty head counts; still no structured worst-tier field in `herdStatus` or `buildObservation`. |

## Notes / limitations

- `allocateSequentialShares` is a compatibility alias of the pro-rata allocator, not a priority-by-id allocator; docs (`nutrient-herd-detail.md`) describe allocation "in proportion to per-head need," matching source.
- Tier math is deterministic and no RNG is consumed; tie-break deaths are a separate mortality concern (stage 5).
- No runtime probe: tier firing was verified by reading thresholds and call sites, not by dispatching a shortage scenario.
