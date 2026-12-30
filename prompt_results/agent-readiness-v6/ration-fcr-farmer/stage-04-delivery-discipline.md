# Stage 4 — Delivery discipline

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Tool surface and trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation / effect | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=feed` | `livestock.ts:131-140`; keys `components`, `quantityKg`, `rationId`, `phase`, `transitionDays`, `bunkCmPerHead`, `moldRisk` | `feedLivestock` `registry-livestock.ts:519-1161` | integer-safe debit of each component lot; rejects short lot before any mutation (`:846-890`) | `consumedComponents`, `bunkCode`, `sortingWastePct` | source-verified |
| Share allocation | proportional | `allocateProportionalShares` (`livestock-reserves.ts:540-572`); `allocateSequentialShares` is a deprecated alias (`:575`) with no live caller | `rollupCohortsHungerThirst` (`:706`), `tierHeadsNutrition`, `herdSufficiency` | — | tier readout | source-verified |
| Hunger/thirst tiers | — | `hungerTierForShare` / `thirstTierForShare` (`livestock-reserves.ts:462-478`) | used by cohort rollup and `herdDecisionProjection` | — | tier labels; note the dashboard tier uses generic 5/30 defaults (RF-03) | source-verified |
| Bunk discipline | `bunkCmPerHead` | `assessBunkSpace` (`livestock-ration.ts:731-770`); recorded on `feedLot` at feed (`registry-livestock.ts:815-820`) | consumed in `herdDiscipline` (`livestock-husbandry.ts:515-525`): `gainMultiplier *= 1 − intakeDiscount`, `yieldMultiplier *= 1 − discount/2` | persisted `feedLot.bunkCmPerHead`; Night gain/yield | `BUNK_CROWDED` code + note | source-verified |
| Sorting waste | — | `sortingWastePct` (`livestock-ration.ts:778-790`) | feed handler computes `creditedKg = round(qty × (1−waste))` and credits that to reserve (`registry-livestock.ts:830-840`) | persisted reserve kg | `sortingWastePct` / `creditedKg` | source-verified |
| Ration switch | `transitionDays` | `RATION_TRANSITION_DAYS = 7` (`livestock-ration.ts:435`); `rationSwitchPenalty` (`:444-456`) | `abrupt = rationChanged && transitionDays < 7`; stamps `lastRationChange{Year,Day}` only when abrupt (`registry-livestock.ts:689-698, 960-967`) | Night adds `healthPenaltyPerDay = 0.6` while elapsed < 7 days (`livestock-husbandry.ts:360-372`) | `ACIDOSIS_RISK` hazard on abrupt switch; switch clock in projection | source-verified |
| Idempotency | dispatcher | content-addressed key (name+args+phase+day+year) in `invokeTool` (`runner/dispatcher.ts:944-980`) | identical repeat returns the cached envelope, no second debit | — | — | source-verified |
| Failure safety | feed handler | debit loop validates every component lot before any `inventory` mutation; short lots return `INSUFFICIENT_INVENTORY` with original state | — | — | — | source-verified |

## Checks

- **Sequential vs proportional:** the handler and tick use proportional shares (`allocateProportionalShares`); the `allocateSequentialShares` alias has zero live callers. The brief's "sequential share allocation" is historical wording. **RF-07 (Low).**
- **Seven-day transition:** feeding the same components again yields `rationChanged = false`; a changed mix fed with `transitionDays: 7` does not stamp the acidosis clock, while `< 7` does and settles after 7 days. Source-verified.
- **Double-debit protection:** a repeated identical call in the same phase/day is served from the idempotency cache; a rejected call returns the pre-call state. Two distinct feed calls in different phases legitimately debit again.
- **Lot ids:** a `mix_tmr` lot gets id `TMR-<year>-<day>-<postings.length+1>` seeded from ledger growth, so it cannot collide on repeat mixes; state uniqueness invariants cover collections.

## Stage verdict

Delivery discipline is implemented and wired end-to-end (integer debits, sorting waste, bunk discount, 7-day switch penalty, idempotent repeat). No blocking defect; the proportional/sequential naming is stale.
