# Findings and fixes

Re-derived on 2026-12-28 from `src/` on the current tree for
`prompts/scenario-prompts/01-chicken-farmer.md`. Evidence class:
`source-verified` throughout; no runtime probe was run (operator authorization
not granted).

Severity scale: **Critical** (§: core-loop blocker / state corruption / harness
crash / money mint), **High** (advertised capability dead, materially
misleading, economically exploitable or major compliance gap), **Medium**
(partial mechanic, hidden state, material agent friction), **Low** (localized
schema/doc/helper drift).

| ID | Severity | Tag |
|---|---|---|
| F-01 | High | Registered layer program strictly dominated by the unregistered baseline |
| F-02 | High | Forced molt net-negative, never resets lay age |
| F-03 | High | Broiler grow-out loss-making at catalog prices |
| F-04 | Medium | `manage_poultry status` `layMultiplier` computed without the clock |
| F-05 | Medium | Free housing capacity + uncharged `housingCostCentsPerHeadDay` |
| F-06 | Medium | Movement certificate required before any sale after purchase (undisclosed) |
| F-07 | Low | `set_eggs` `expectedPlacementDays` ignores 126-day rearing |
| F-08 | Low | `perform_species_chore collect_eggs` unusable on an unregistered layer flock |
| F-09 | Low | `buy_livestock` schema does not admit the handler's species aliases |
| F-10 | Medium | `perform_species_chore` bypasses scheduler crew capacity |
| F-11 | Low | `perform_species_chore` description says "no saleable lot", handler mints a lot |

---

## F-01 (High) — Registered layer program is strictly dominated

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/poultry.ts` — `layerLayMultiplier`,
`layerProductionFactor`, `advanceLayerProgramNight`; compared with the
unregistered fallback in `src/farmbench/engine/livestock-tick-helpers.ts:365-380`
(`layerCycle` is `null` when `poultryCycle` is absent) and `:562-575`.

**Defect:** `layerLayMultiplier(batch, clock) = min(1, lightFactor × shellFactor
× ageFactor)` and every factor is ≤ 1. Registering a layer flock therefore
starts at 0.85 × 0.85 = 0.72 of the unregistered 0.85 eggs/head/day and decays
to 0.51 by day 510; the registered shell quality also lowers
`eggShellQualityMultiplier` in `sellLivestockProduct` whenever shell < 100.
Registration is free but has no upside other than the (also net-negative)
hatchery and molt; 60 hens lose ≈ 50,165 c/yr (≈ 12% of revenue).

**Fix (exact method):**
- In `layerLayMultiplier` (`engine/poultry.ts`), lift the cap to allow a
  *verified* premium: return e.g.
  `min(1.08, lightFactor * shellFactor * ageFactor)` with light > 14 adding a
  published premium (e.g. `0.5 × (hours-14)/4` capped at 0.05) and age at 1.0
  for the first 150 mature days; or
- keep `min(1, …)` but apply an explicit **unregistered baseline penalty**
  (e.g. `0.75` multiplier on the `layerCycle === null` branch in
  `livestock-tick-helpers.ts:572`) so that opting into the registered program
  is the profitable choice; and document the change in `lat.md/livestock.md`.

**Positive regression:** a 60-hen registered flock with `light 14` out-yields
the same unregistered flock over 365 days (source unit test on
`layerProductionFactor` / tick accrual); registered annual revenue ≥
unregistered.
**Negative regression:** a flock with `light 8` (lightFactor 0) yields 0 eggs
and `poultryAlerts` surfaces `light < 14`; an unregistered flock still yields
its published baseline (no zero-output regression).

---

## F-02 (High) — Forced molt is net-negative and never resets lay age

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/poultry.ts` — `startForcedMolt`,
`advanceLayerProgramNight` molt-recovery branch (clears `moltDay`, adds +4
`shellQualityPct`; **does not** touch the placement stamp); `MOLT_COST_CENTS =
2500`, `MOLT_RECOVERY_DAYS = 45`, multiplier 0.15 while molting.

**Defect:** 2500 c flat charge (per call, not per head) + 45 days at 15% lay
+ no age reset = strictly negative return for any flock size. `layerAgeFactor`
keeps decaying from the original placement, so the "second lay cycle" the molt
advertises never occurs.

**Fix (exact method):** in `advanceLayerProgramNight`'s recovery branch, rewrite
the batch's `placementYearIndex/placementDay` (or add `moltResetOrdinal`) so
`layerAgeFactor` restarts at ~0.95 after recovery, and scale `MOLT_COST_CENTS`
to `birdCount` (e.g. 15 c/head, min 2500). Update `lat.md/livestock.md`
("forced molt restores the pullet age curve").

**Positive regression:** a laying batch molts at day 300, recovers at day 345
with `matureDays` reset and lay multiplier ≥ 0.9; the flock's remaining-horizon
cash from the moment of molt is higher than not molting.
**Negative regression:** `ALREADY_MOLTING` still rejects a second molt; a molt
with insufficient cash returns `INSUFFICIENT_FUNDS` and changes nothing.

---

## F-03 (High) — Broiler grow-out is loss-making at catalog prices

**Evidence:** source-derived arithmetic (`COHORT_DAILY_GAIN_KG.broiler = 0.06`,
`animal.daily_feed_kg_per_head = 0.11`, purchase 400 c, meat-chicken 130 c/lb,
dressing 0.72, feed ~50 c/kg).

**Where:** `src/farmbench/engine/livestock-health.ts:288` (gain ceiling),
`src/farmbench/engine/livestock-tick.ts:545` (gain capped by
`cohortGrowthPotentialKg`), `catalog/data/products/livestock.json` (130 c/lb),
`catalog/data/animals/animals.json` (400 c purchase, 0.11 kg/day feed),
`catalog/data/products/feed.json` (45–55 c/kg).

**Defect:** revenue reaches ≤ 216,670 c per 300-head batch at 3.5 kg, while the
purchase + starter + feed total is ≥ 218,670 c. The best case (slaughter day
58) is −2,000 c; the first legal slaughter (day 52, 3.16 kg because 49 days
yields only 2.98 kg < 3.15 kg gate) is −13,148 c. No agent action (bedding,
vaccination, welfare premium up to 1.08) recovers the gap: at welfare 1.08 the
58-day batch reaches ≈ +15,300 c, so welfare/grade lever maths should be
re-derived before fixing the price.

**Fix (option A — inputs):** recalculate `catalog/data/products/livestock.json`
`meat-chicken` base from 130 to ≈ 160 c/lb, or lower the broiler purchase from
400 to ≤ 200 c/head, or set `COHORT_DAILY_GAIN_KG.broiler` to 0.085 so the
batch reaches 3.5 kg at ~41 days (48 days) instead of ~58 days, covering the
feed tail.
**Fix (option B — feed):** in `livestock-tick.ts` growth, cap feed draw at the
gain requirement (`cohortGrowthPotentialKg × FCR`) instead of the flat
`daily_feed_kg_per_head`, removing the wasted 0.02 kg/day/head at the gain cap.

**Positive regression:** a 300-head broiler batch bought at day 1, processed at
the first legal day, has positive net cash at the published prices.
**Negative regression:** a batch processed at day 45 still refuses with
`IMMATURE_BATCH` naming `manage_livestock action=feed`; feed waste above the
gain cap is not charged twice.

---

## F-04 (Medium) — `manage_poultry status` reports `layMultiplier` without the clock

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/poultry.ts` (status branch) calls
`layerLayMultiplier(batch)` with no second argument; `layerLayMultiplier`
returns `1` when `clock`/placement is absent (`engine/poultry.ts:660-700`).

**Defect:** the readout omits the age factor (and light/shell behave as if
fresh), so the displayed multiplier is up to ~4–18% above what the Night tick
applies. An agent comparing `status` to actual egg accrual sees a discrepancy.

**Fix:** pass `state.clock`:
`layerLayMultiplier(batch, state.clock)` (the function already accepts
`clock?: SimClock`), and include `ageDays`/`ageFactor` in the batch view.

**Positive regression:** `manage_poultry status` at day 300 shows a multiplier
equal to `layerProductionFactor(herd, state.clock).multiplier`.
**Negative regression:** a batch with no placement stamp still returns 1 (no
crash) and a fresh registration returns 0.85.

---

## F-05 (Medium) — Free housing capacity and uncharged housing upkeep

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/housing.ts` `invokeCreateHousing`
(no cash posting for a created building); `src/farmbench/engine/housing.ts`
`HOUSING_GUIDE_MATRIX[*].housingCostCentsPerHeadDay` (2 c for confinement) —
grep across `src/` shows **no caller**.

**Defect:** an agent can create a 1,500-head coop for 0 c and never pay the
2 c/head/day the guide publishes; the layer margin in stage 8 is therefore
overstated vs. the model's own documentation by up to 43,800 c/yr for 60 hens
(≈ 11%).

**Fix:** debit `create_housing` at a published `costCentsPerHead` from the
housing catalog (or `HOUSING_GUIDE_MATRIX`), and charge
`housingCostCentsPerHeadDay × head / 4` per tick in `runLivestockTick` for each
bound housing (fall back to the herd's `housing` string when no structure is
bound). Document in `lat.md/livestock-systems.md`.

**Positive regression:** creating a 1,000-head coop debits cash once; a
confinement layer herd shows a housing line in the ledger every day.
**Negative regression:** no housing cost is charged for a zero-head herd; a
free-range herd is charged 0 (guide says 0).

---

## F-06 (Medium) — Movement certificate blocks all sales after `buy_livestock`

**Evidence:** source-verified.

**Where:** `buyLivestock` (`registry-livestock-sales.ts`) appends a purchase
movement without a `certificateId`; `certificateForHerd`
(`engine/livestock-movements.ts`) returns `null` when any movement lacks one;
`livestockSaleGate` (`engine/livestock-sale-gate.ts:758`) returns
`CERTIFICATE_REQUIRED` with `enablingTool: 'manage_livestock action:movement'`.

**Defect:** a chicken farmer who buys pullets and then tries to sell the first
eggs gets `CERTIFICATE_REQUIRED`; nothing in the poultry flow (`poultryNextActions`,
stage docs, the buy result) mentions the certificate. The refusal does name the
remedy, so it is recoverable (Medium).

**Fix:** either (a) let `buyLivestock` seed a movement certificate for
within-premises purchase (`certificateId: CERT-BUY-<herd>`), or (b) add the
`movement` step to `poultryNextActions` when `certificateForHerd` is null, and
to `poultryAlerts`.

**Positive regression:** buy → collect → sell succeeds without `CERTIFICATE_REQUIRED`,
or `poultryNextActions` lists `manage_livestock action=movement` before the
first sale.
**Negative regression:** an animal moved without a certificate still blocks
(`CERTIFICATE_REQUIRED`) and the financial fine path is untouched.

---

## F-07 (Low) — `set_eggs` placement estimate ignores rearing

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/poultry.ts#setIncubatorEggs` —
`expectedPlacementDays = clock.day + INCUBATION_DAYS`.

**Defect:** a chick must also be *placed* (`placeChicks`) and then rear 126
days before laying; the estimate does not say `expectedPlacementDays` is only
the hatch.

**Fix:** add a `notStartedLayingUntilDays` (day + 21 + 126) to the result, or
rename the field to `expectedHatchDays` and document the 126-day rearing delay
in the tool description.

**Positive regression:** the field matches `advanceHatcheryNight`'s actual
hatch day.
**Negative regression:** none (readout only).

---

## F-08 (Low) — `collect_eggs` chore unusable on an unregistered layer flock

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/species-husbandry.ts` `collect_eggs` branch
(`layerProductionFactor(herd, clock).layingHead <= 0` → `PRECONDITION_FAILED:
no active laying batch`).

**Defect:** only `manage_livestock collect` works on an unregistered layer
flock; the species chore fails. Both are documented tools, so the agent
discovers by trial.

**Fix:** fall back to `Math.floor(herd.head)` when `herd.speciesId === 'layer'`
and `herd.poultryCycle === undefined` (the unregistered accrual is real).

**Positive regression:** `perform_species_chore collect_eggs` on an unregistered
layer flock mints the `EGG-CHORE-…` lot.
**Negative regression:** the chore still rejects on a non-layer species.

---

## F-09 (Low) — `buy_livestock` schema omits handler aliases

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/livestock/livestock.ts:161` inputSchema
`species` enum is `ANIMAL_IDS` (canonical only); the handler calls
`canonicalSpeciesId` (`normalizeLivestockSpeciesId`,
`calibrated-livestock.ts:127`), which maps `hen→layer`, `layers→layer`,
`chicken→broiler`, `meat_chicken→broiler`, etc.

**Defect:** aliases accepted by the handler are rejected by the exported schema
(`validateToolArgs`), and the alias `chicken` silently resolves to `broiler`
(a "chicken farmer" asking for `chicken` gets broilers).

**Fix:** add the alias list to the schema description (or enumerate them), and
at minimum document the `chicken → broiler` mapping so it is not a silent trap.

**Positive regression:** `buy_livestock species:'hen'` either works or returns a
clear unknown-species error; `species:'chicken'` states it buys broilers.
**Negative regression:** an unknown string still fails without state change.

---

## F-10 (Medium) — `perform_species_chore` bypasses scheduler crew capacity

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
(only posts `costCents`; no crew-hour accounting) vs
`src/farmbench/tools/registry/animal-care.ts:495-527` (`husbandry_task`
enforces `phaseCapacity(...).crewHours` and rejects with crew capacity info).

**Defect:** species chores are billed in money but cost no laboured hours, so
an owner could run unlimited registered chores per phase with no capacity
constraint, unlike every other husbandry action.

**Fix:** call the same `phaseCapacity` claim helper from `performSpeciesChore`
(hours from `SPECIES_CHORES`) and return the crew-capacity refusal, keeping the
per-phase chore count cap (`HERD_CHORE_PHASE_CAP`).

**Positive regression:** the 9th chore in a phase returns the crew-capacity
code (or overtime charge) consistently with `husbandry_task`.
**Negative regression:** a single chore per phase still succeeds and posts
its cost once.

---

## F-11 (Low) — Chore description / behaviour drift

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/species-husbandry.ts` description:
`collect_eggs (counting only, no saleable lot)`; the handler
(`species-husbandry.ts` collect_eggs branch) mints an inventory lot
`EGG-CHORE-<herd>-<year>-<day>` with `valueCents = dozens × 320`.

**Fix:** update the description to state that `collect_eggs` books a graded
origin-stamped egg lot (the `SPECIES_CHORES` label already says so:
"Collect and book a graded, origin-stamped egg lot").

**Positive regression:** the tool description matches the handler result
(description text assertion).
**Negative regression:** none.

---

## Not found (checked and cleared)

- `sell_product` caller price injection: `PRODUCT_PRICE_ARGS` refused.
- Live-sale caller price/class/commission: state-derived, caller upgrades rejected.
- Duplicate registration of `manage_poultry`: exactly one entry in `TOOL_REGISTRY`.
- Egg/dozen unit conversion: `unitsPerPriceUnit = 12` applied at collection and
  sale; lot unit `'egg'`.
- Cross-outlet gate bypass: all five outlets call `livestockSaleGate`.
- Dead constants: `INCUBATION_DAYS`, `PULLET_REARING_DAYS`,
  `BROILER_GROWOUT_DAYS`, `dailyMortality`, `reserveCoverageDays`,
  `checkHousingCapacity` all have live callers.
- `assertPoultryState` / `assertPredationState` are wired into the invariant hub.
