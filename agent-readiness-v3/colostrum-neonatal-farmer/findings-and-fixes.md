# Findings and fixes — Colostrum-and-Neonatal Farmer (v3)

All findings are NEW for this prompt (no v1/v2 colostrum folder exists). The last section records the current status of the closely related v2 cow / small-ruminant findings and the post-v2 fixes verified in this re-audit.

## Severity-ranked findings

### CN-01 — Critical (NEW): colostrum has no survival effect

**Evidence.** `giveColostrum` writes `calvesFed`/`calvesMissed` to `herd.colostrum` (`src/farmbench/engine/livestock-nutrition.ts:327-391`), and `colostrumStatus` reports them (`:290-308`), but a repository-wide search finds no consumer in mortality, health, welfare, growth, weaning, sale pricing, or scoring. `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:176-237`) has inputs only for feed, water, condition, health, thermal, crowding, disease, and a coarse `age`; `mortalityCheck` (`src/farmbench/engine/livestock.ts:141-150`) passes none of them from colostrum. Seed-1 probe: two 40-ewe bred herds, one fed all available colostrum and one not, produced identical head counts over 60 days.

**Fix.** Add `neonatalCover` and a real `ageClass` to `DailyMortalityInput` in `src/farmbench/engine/livestock-reserves.ts`; apply a neonate factor (low when `calvesFed/newborns` is high, elevated when missed). Thread from `src/farmbench/engine/livestock-tick.ts` (where `herd.colostrum` is available) through `mortalityCheck`. Add a regression test asserting fed > missed survival under the same seed.

### CN-02 — Critical (NEW): no neonate mortality path and no weaned-head economics

**Evidence.** `mortalityCheck` never passes an age class; `dailyMortality` only has `age === 'young'`/`'old'` bumps (`src/farmbench/engine/livestock-reserves.ts:220-226`), while `ageClassForAge === 'neonate'` is used only for a disease factor in `src/farmbench/engine/livestock-cohorts.ts:637`. Births add generic `head` (`src/farmbench/engine/livestock-breeding.ts:256-265`); there is no `weanedHead`/`calvesWeaned` field in `HerdState` and no weaning transition. Consequently "surviving saleable head" cannot be attributed to neonatal care.

**Fix.** Add `newborns`, `calvesFed`, `calvesMissed`, `calvesWeaned`, and a weaning-day stamp to `src/farmbench/engine/state/types.ts#HerdState`; settle the transition in `src/farmbench/engine/livestock-tick.ts` using `daysSinceBirth`; price weaned calves/lambs in `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` and `process_livestock`; add a NAV line in `src/farmbench/engine/scoring.ts#computeDetailedNav`. Update the relevant `invariants-livestock` bounds.

### CN-03 — High (NEW): assisted births create zero colostrum reserve

**Evidence.** `assistBirthLivestock` calls `recordHerdBirth(birthed, state.clock)` with no `reserveL` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:708-724`). `recordHerdBirth`'s signature defaults reserve to 0 (`src/farmbench/engine/livestock-nutrition.ts:311-324`), whereas the Night calving path passes `birthGain × COLOSTRUM_LITRES_PER_CALF` (`src/farmbench/engine/livestock-tick.ts:994-998`). A subsequent `give_colostrum` on an assisted birth can only report "no colostrum reserve available".

**Fix.** Pass `COLOSTRUM_LITRES_PER_CALF` as the third argument in `assistBirthLivestock`; add a test that an assisted calving yields a feedable reserve.

### CN-04 — High (NEW): dystocia risk is unreachable without mate selection and absent from observation

**Evidence.** `dystociaAtCalving` returns the calm result unless `herd.breedingInputs?.sireBirthWeightKg` is defined (`src/farmbench/engine/livestock-husbandry.ts:387-388`), and the Night tick gates the call the same way (`src/farmbench/engine/livestock-tick.ts:379-387`). The only setter is `manage_livestock action=breed` with `sireBirthWeightKg` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:340-361`), which the persona does not use; buying a bred herd sets `breeding` but no sire weight. `buildObservation` has no dystocia alert (`src/farmbench/engine/observe.ts:1818-1855`).

**Fix.** Compute a dam-side baseline risk in `dystociaAtCalving` from `avgWeightKg`/`conditionScore`/`healthPct`/age when no sire weight exists; add a `calving-risk` alert with `requires: 'assist_birth'` in `buildObservation`; keep the sire-weight advisory as an aggravator.

### CN-05 — High (NEW): mineral deficiencies are caller-supplied, not diagnosed or surfaced

**Evidence.** `deficienciesFollowup` accepts any array of non-empty strings and writes it verbatim (`src/farmbench/tools/livestock/registry-livestock-followups.ts:663-688`); no engine helper derives flags from ration/feed/BCS. `buildObservation` never reads `herd.minerals.deficiencyFlags` (`src/farmbench/engine/observe.ts`). Probe: arbitrary `selenium low`/`zinc low` labels were accepted and then cleared by a supplement with no evidence requirement.

**Fix.** Add a derived `assess_mineral_status` tool using `evaluateRation`, `feedHazardHealthFactor`, and BCS; mark caller labels as `observed`; add a deficiency alert in `buildObservation` with `requires: 'supplement_minerals'` and `daysOfCover < 3` threshold.

### CN-06 — High (NEW): no post-birth colostrum-window alert; 1-day window can close silently

**Evidence.** The calving alert requires `breeding.status === 'bred'` (`src/farmbench/engine/observe.ts:1818-1830`), which the Night tick resets to `open` at birth; no alert uses `colostrumStatus.windowOpen`. `COLOSTRUM_WINDOW_DAYS = 1` (`src/farmbench/engine/livestock-nutrition.ts:21`). Probe: zero calving/colostrum alerts in the observation immediately after a birth, even though `get_herd_status` showed `windowOpen: true`.

**Fix.** Add `colostrumAlerts` to `buildObservation` using `colostrumStatus`, with `requires: 'give_colostrum'` and the reserve/newborn counts from CN-08.

### CN-07 — Medium (NEW): colostrum is free

**Evidence.** `colostrumFollowup` posts no ledger entry and consumes no inventory (`src/farmbench/tools/livestock/registry-livestock-followups.ts:713-767`); `giveColostrum` is a pure state transform (`src/farmbench/engine/livestock-nutrition.ts:327-391`). Minerals consume priced inventory and copper posts a vet bill, but colostrum costs nothing.

**Fix.** Post a balanced per-litre ledger entry (or consume a purchased `colostrum-replacer` lot) and return `costCents` in the result, so the tradeoff in the prompt ("its cost") exists and can be calibrated.

### CN-08 — Medium (NEW): newborn count not exposed; misleading missed count

**Evidence.** `ColostrumStatus` exposes `windowOpen`, `reserveL`, `calvesFed`, `calvesMissed`, `ageDays` only (`src/farmbench/engine/livestock-nutrition.ts:280-308`). Probe: a 2-lamb drop (4 L reserve) asked to feed 40 calves returned `calvesMissed: 38`.

**Fix.** Add `newborns` to `ColostrumStatus`/`recordHerdBirth`; clamp `missedCalves` to `newborns - fedCalves`; expose both in `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:178`).

### CN-09 — Medium (NEW): copper assessment is commit-then-report with provisional constants

**Evidence.** `assessCopperPoisoning` is pure but is only invoked inside the committing `mineralsFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:541-546`); there is no read-only risk tool. The entire curve is marked PROVISIONAL (`src/farmbench/engine/livestock-nutrition.ts:43-51`), and any positive `mineral-mix` dose to sheep is `poisoned: true` (`:439-454`). A livestock dry-run path does exist (`src/farmbench/tools/registry.ts:198`) but is not surfaced as decision support.

**Fix.** Expose `assess_copper_risk` as a read-only tool; document dry-run for `manage_livestock`; add a low-dose band and calibrate/source the constants.

### CN-10 — Medium (NEW): withdrawal gating works but is undisclosed in observation

**Evidence.** Withdrawal is enforced at sale/collect (`src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:237,429`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:272,388-395`), but `buildObservation` never lists active treatments or `withdrawalTicksRemaining`. This is the residual of v2 small-ruminant N1.

**Fix.** Add a withdrawal alert in `buildObservation` with remaining ticks and blocked products, with `collect`/`process_livestock` as enabling tools.

### CN-11 — Medium (NEW, by design): no profitability floor; neonatal care does not move NAV

**Evidence.** Seed-1 probe: opening NAV 26,586,000 → day-365 NAV 22,090,360 cents (−$44,956), matching the documented ~$50k reference loss (`lat.md/validity-evidence#Baselines`). No scorer field reads colostrum/mineral state. Per the brief, fixed-cost/yield calibration is a product/external-data decision, not a code fix.

**Fix.** Land CN-01/CN-02 first, then publish a reviewed profitability floor and fixed-cost/yield calibration. Do not invent constants.

### CN-12 — Low (NEW): stillbirth banks a colostrum reserve

**Evidence.** `recordHerdBirth` books `birthGain × 2` L unconditionally (`src/farmbench/engine/livestock-tick.ts:994-998`) even when `dystocia?.calfLost === true` reverts head at `:977`.

**Fix.** Pass 0 reserve when the dystocia draw kills the calf.

## Post-v2 fixes verified in this re-audit

| ID | Prior status | Current status | Evidence |
|----|--------------|----------------|----------|
| FX-01 | v2 cow-farmer F3 "colostrum dead end" still-open | **FIXED** | `recordHerdBirth(..., birthGain × COLOSTRUM_LITRES_PER_CALF)` at `src/farmbench/engine/livestock-tick.ts:994-998`; probe reserve 4 L at first calving. |
| FX-02 | v2 colostrum helper advisory/no clear tool path | **FIXED** | `give_colostrum` dispatched to `colostrumFollowup` at `src/farmbench/tools/livestock/registry-livestock-followups.ts:713-767,1045-1047`; probe allowed/rejected outcomes correct. |
| FX-03 | v2 copper was a flat refusal | **FIXED** | Committable dose with deaths, health penalty, vet bill, and 112-tick withdrawal (`src/farmbench/engine/livestock-nutrition.ts:420-642`); probe verified. |
| FX-04 | v2 cow "purchased cattle cannot breed/calve" | **FIXED (partial)** | Bought-bred stock calves in-year (`advanceHerdGestation`); open stock still cannot clear the 450-day cow age floor in 365 days (see `agent-readiness-v3/breeding-genetics-farmer`, BG-02). |
| FX-05 | v2 parturition scheduled item dead | **FIXED** | Consumed and surfaced in `buildObservation` (`src/farmbench/engine/observe.ts:707-722,1844-1855`). |

## Recommended fix order

1. CN-01 + CN-02 (make survival and weaned head respond to colostrum/minerals) — without these, nothing else pays.
2. CN-03 + CN-04 (connect assist birth to colostrum; make dystocia observable without mate selection).
3. CN-05 + CN-06 + CN-10 (decision support: diagnosed deficiencies, open window, withdrawal disclosure).
4. CN-07 + CN-08 (cost and newborn-count correctness).
5. CN-09, CN-12 (calibration/consistency).
6. CN-11 is a product/external-data decision; do not block the other fixes on it.
