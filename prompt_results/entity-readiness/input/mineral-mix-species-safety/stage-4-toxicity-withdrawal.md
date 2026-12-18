# Stage 4 — Toxicity and withdrawal

Claim under test: `assessCopperPoisoning` changes herd health and records the documented
withdrawal days that block a sale; the dose settles through the tick/year boundary and
reconciles with NAV.

**Result: fully functional** with the MIN-02 write-off caveat. All evidence below is
**source-verified**.

## Evidence matrix

| Gate | Status | Public tool / symbol | Handler / mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| E — Exposed | pass | `manage_livestock action=minerals|feed`, `assess_copper_risk` | closed schemas; outcome code `COPPER_TOXICITY` | — | assessment / outcome data | — | `livestock-nutrition.ts#COPPER_OUTCOME_TAG`, line 80 | source-verified |
| R — Reachable | pass | `manage_livestock` with a sheep herd + `mineral-mix` lot | handler resolves lot from inventory | — | — | none on refusal | `registry-livestock-followups.ts#mineralsFollowup`, lines 695-721 | source-verified |
| X — Executed | pass | `action=minerals` / `action=feed` | `applyCopperPoisoning` lowers head/health/value, stamps disease + withdrawal | `applyNightlyCopperDose` | `deathsHead`, `dosedHead`, `severity`, `doseMgPerHead` | veterinary bill debit / cash credit | `livestock-nutrition.ts#applyCopperPoisoning`, lines 781-903; `registry-livestock-followups.ts#mineralsFollowup`, lines 776-862 | source-verified |
| F — Effective | pass | `livestockSaleGate` | withdrawal gate via `saleGateForHerd` | Night derives exposure | `WITHDRAWAL_ACTIVE`, `WITHDRAWAL_BLOCKED`, `COHORT_MIXED_WITHDRAWAL` | — | `livestock-sale-gate.ts#livestockSaleGate`, lines 648-666; `livestock-cohorts.ts#saleGateForHerd`, line 1730 | source-verified |
| O — Observable | pass | `get_herd_status`, `manage_livestock action=inspect`, `get_food_safety_status` | `withdrawal.ticksRemaining`, `blockingTreatmentId` | — | `ticksRemaining`, `daysRemaining`, `enablingTool` | — | `registry/foundation.ts#herdStatus` withdrawal block, lines 478-487; `registry-livestock.ts#manageLivestock` inspect branch, lines 262-298; `w3-read-tools.ts#foodSafetyStatusTool`, lines 401-488; `food-safety-residue-lab.ts#residueLabGate`, lines 153-174 | source-verified |
| S — Settled | partial | — | dose/withdrawal/health persist; value drops | Night write-down does not capture tool-time copper value loss | NAV = Σ `herd.valueCents` | no livestock write-off line for copper deaths (MIN-02) | `livestock-nutrition.ts#applyCopperPoisoning`, lines 795-807; `scoring.ts#computeNav`, livestock sum line 797-800; `livestock.ts#updateLivestock`, lines 577-588, 671-681 | source-verified |
| P — Repeatable | n/a | — | — | — | — | — | — | — |

## Complete trace (section 4)

1. **Assessment** — `assessCopperPoisoning` (`livestock-nutrition.ts`, lines 558-635) returns
   `healthPenalty = 6 + 22*severity` (lines 614-619), `deathsHead = floor(head*severity*0.2)`
   (lines 607-609), `withdrawalDays = COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`,
   `withdrawalTicks = 28*4 = 112` (lines 94-95, 626-627), and
   `vetCostCents = 5_000 + 750*head` (lines 628-630). **source-verified**.
2. **Mutation** — `applyCopperPoisoning` (lines 781-903) reduces `herd.head` (line 821/889),
   `herd.healthPct` (lines 797-800), and prorates `herd.valueCents` by surviving head
   (lines 801-807). Without individuals it records a `recordTreatment` with the 112-tick
   withdrawal and a copper id (lines 810-817); with individuals it stamps per-animal
   `diseaseId: 'copper_toxicity'`, `withdrawalUntilYearIndex/Day`, and `healthStatus`
   `infected`/`exposed` or `dead` (lines 837-885). `copperWithdrawalUntilDay` handles the
   year rollover (lines 702-716). **source-verified**.
3. **Night health pass** — `applyNightlyCopperDose` (`livestock-tick.ts`, lines 1944-1958)
   calls the mutation once per persisted `(lotId, yearIndex, day)` stamp. The nightly
   value loss flows into `livestock.ts#updateLivestock`'s
   `livestockBookValueWrittenDownCents` (lines 577-588) and its write-down entry
   (lines 671-681). **source-verified**.
4. **Observation** — `get_herd_status` publishes the structured
   `withdrawal.active/ticksRemaining/blockingTreatmentId/treatments` block
   (`registry/foundation.ts`, lines 478-487), while `manage_livestock action=inspect`
   returns the herd's persisted `treatments` and per-animal `withdrawalUntilDay`
   (`registry-livestock.ts`, lines 262-298); `get_food_safety_status`
   (`w3-read-tools.ts#foodSafetyStatusTool`, lines 401-488) publishes per-herd
   `withdrawal.ticksRemaining`, `blockingTreatmentId` and each treatment's remaining ticks.
   The per-lot sale projection `food-safety-residue-lab.ts#residueLabGate` publishes
   `WITHDRAWAL_ACTIVE` with `withdrawalTicksRemaining`, `daysRemaining`, `withdrawalCause`
   and `enablingTool` (lines 153-174). **source-verified**.
5. **Sale gate** — `livestockSaleGate` (`livestock-sale-gate.ts`, lines 471-755) calls
   `saleGateForHerd(herd, herd.treatments ?? [], currentTick, animalIds)` (lines 648-653)
   and returns `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` with the blocking treatment
   and remaining ticks (lines 654-666). The gate is the single funnel for live-animal and
   product outlets. **source-verified**.
6. **Ledger/scoring** — the handler posts `veterinary` debit / `cash` credit for the vet
   bill (`registry-livestock-followups.ts`, lines 784-803; `registry-livestock.ts`, lines
   774-793). `computeNav` counts `Σ herd.valueCents` (`scoring.ts`, lines 797-800), so the
   value loss reaches NAV. **source-verified**.
7. **Invariants** — `copperDoseStamps` is capped/bounded in
   `state/invariants-livestock.ts#assertLivestock` → `assertHerdMilkingAndStamps`
   (lines 169-180); treatment/withdrawal
   caps are enforced by the shared health seam. **source-verified**.

## Caveat

**MIN-02 (Medium)** — for doses booked at tool-call time (`mineralsFollowup`,
`feedLivestock`), the copper death value reduction happens before the nightly
`livestockBookValueWrittenDownCents` comparison, so no `livestockWriteOffEntries` line
records the loss. NAV drops but the double-entry books do not show a matching asset
write-off. See [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit (toxicity / withdrawal)

The prior report's hedges about dose-based toxicity, the 28-day withdrawal and the sale
block are now confirmed as live current source (`COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`,
`withdrawalTicks = 112`, `livestockSaleGate` withdrawal branch). These are **source-verified**
and are not re-reported as open findings.
