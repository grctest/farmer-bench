# Stage 5 — Recovery

Claim under test: the sheep-correct mineral resolves the deficiency without reapplying the
toxicity charge, and the withdrawal expiry is observable.

**Result: partially functional** (MIN-01 caveat). All evidence below is **source-verified**.

## Evidence matrix

| Gate | Status | Public tool / symbol | Handler / mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| E — Exposed | pass | `order_input` for `sheep-mineral`, `assess_copper_risk` | closed schema; `sheep-mineral` SKU | — | `recommendedProductId: 'sheep-mineral'` | none | `feed.json#sheep-mineral`, `livestock-nutrition.ts#assessCopperRisk`, line 693 | source-verified |
| R — Reachable | pass | `order_input` + `manage_livestock action=minerals` | lot must be `sheep-mineral` for clean recovery | — | — | none | `registry-livestock-followups.ts#mineralsFollowup`, lines 699-721 | source-verified |
| X — Executed | pass | `action=minerals` with a `sheep-mineral` lot | `supplementMinerals` + `mineralBalancingDose` clears one flag | `applyMineralTick` | `clearedFlags`, `inventoryKg`, `balance` | none (no vet bill) | `registry-livestock-followups.ts#mineralsFollowup`, lines 864-890; `livestock-nutrition.ts#supplementMinerals`, lines 237-269 | source-verified |
| F — Effective | pass | `assessCopperPoisoning` on `sheep-mineral` returns clean | `copperMgPerKg: 0` and `speciesScope: ['sheep']` → no poisoned branch | — | `band: 'none'`, `poisoned: false` | no second toxicity charge | `livestock-ration.ts#FEED_COMPOSITION_CATALOG`, lines 344-348; `livestock-nutrition.ts#assessCopperPoisoning`, lines 580-587 | source-verified |
| O — Observable | pass | `get_food_safety_status`, `get_herd_status`, `assess_mineral_status` | countdown from persisted treatment ticks | — | `ticksRemaining`, `daysRemaining`, `enablingTool` | none | `w3-read-tools.ts#foodSafetyStatusTool`, lines 401-488; `food-safety-residue-lab.ts#residueLabGate`, lines 153-174; `registry/foundation.ts#herdStatus`, lines 478-487 | source-verified |
| S — Settled | partial | — | `sheep-mineral` dose at tool time is not stamped; a same-day copper dose can be re-applied | nightly copper path is stamped | — | extra vet bill / extra deaths possible (MIN-01) | `registry-livestock-followups.ts#mineralsFollowup`, lines 770-862 (no `copperDoseStamps` write); `livestock-nutrition.ts#copperDoseStampKey`, lines 911-917 | source-verified |
| P — Repeatable | n/a | — | — | — | — | — | — | — |

## Complete trace (section 4)

1. **Clean recovery SKU** — `FEED_COMPOSITION_CATALOG['sheep-mineral']` has
   `copperMgPerKg: 0` and `speciesScope: ['sheep']` (`livestock-ration.ts`, lines 344-348).
   `assessCopperPoisoning` returns its `clean` object when the profile is undefined, has no
   copper, or includes the species (`livestock-nutrition.ts`, lines 580-587), so a
   `sheep-mineral` dose never enters the poisoning branch: no health hit, no deaths, no vet
   bill, no new withdrawal. **source-verified**.
2. **Deficiency recovery** — `mineralsFollowup` on a clean lot calls `supplementMinerals`
   (lines 747-753), computes `mineralBalancingDose` (lines 754-757) and clears at most the
   single oldest real flag (lines 758-765), echoing any caller `clearDeficiencies` as
   ignored (line 746, 840-842). The nightly `applyMineralTick` repeats this cover-based
   balancing (`livestock-nutrition.ts`, lines 163-195). **source-verified**.
3. **Recommendation** — `assessCopperRisk` returns `recommendedProductId: 'sheep-mineral'`
   when a normalized sheep species is paired with `mineral-mix` (`livestock-nutrition.ts`,
   line 693), giving the agent a discoverable recovery path. **source-verified**.
4. **Withdrawal expiry observation** — the copper treatment persists `withdrawalTicks =
   112`; `get_food_safety_status` publishes per-herd remaining ticks
   (`w3-read-tools.ts#foodSafetyStatusTool`, lines 401-488), while the sale-side
   `residueLabGate` derives `daysRemaining = withdrawalDaysRemaining(ticks)` and an
   enabling tool (`food-safety-residue-lab.ts`, lines 153-174). `get_herd_status`
   publishes `withdrawal.ticksRemaining` from `saleEligibility`
   (`registry/foundation.ts`, lines 478-487). The gate re-computes remaining ticks from
   `recordTreatment`'s start tick against `currentTick`, so expiry comes from the clock,
   not a caller label. **source-verified**.
5. **Night caller** — `applyNightlyCopperDose` writes `copperDoseStamps` keyed by
   `(lotId, yearIndex, day)` capped at `MAX_COPPER_DOSE_STAMPS` (`livestock-nutrition.ts`,
   lines 951-974). `feedLivestock` writes the same stamp (`registry-livestock.ts`, lines
   945-951). **source-verified**.
6. **Gap (MIN-01)** — `mineralsFollowup` applies `applyCopperPoisoning` directly (lines
   770-862) but never writes `copperDoseStamps`, and `applyCopperPoisoning` itself does not
   add a stamp. A second `action=minerals` call with the same copper lot on the same
   year/day therefore re-applies health loss, deaths, vet bill and a fresh withdrawal.
   The feed path and nightly path are stamped; the explicit minerals path is not.
   **source-verified**.

## Resolved since prior audit (recovery)

`sheep-mineral` is confirmed as a clean, copper-free recovery SKU with a discoverable
recommendation, and withdrawal expiry is observable from persisted treatment ticks. These
prior hedges are **source-verified** and are not re-reported as open findings. The open
recovery defect is narrowly the missing same-day stamp on the explicit minerals path
(MIN-01).
