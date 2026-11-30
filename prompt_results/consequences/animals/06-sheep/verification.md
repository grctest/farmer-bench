# Verification — sheep

## Execution limits

No runtime probe was run. No dispatcher call was authorized. No tests, lint, typecheck, `lat check`, full check chain or live provider was executed. Nothing was written outside `prompt_results/consequences/animals/06-sheep/`. All results are **source-verified** or **committed-artifact**; no claim is labelled `runtime-probed`.

## Source checks performed

- Read the current prompt and `prompts/consequences/README.md`; read non-test `lat.md/` design docs (`livestock.md`, `livestock-systems.md`, plus the remediation/tool-catalog map they cite) and root `README.md`/`CHANGELOG.md` context.
- Read the current animal catalog row for `sheep` and the engine anchors: `grazing.ts` (`grazePaddock`, `restPaddockGrowth`, `checkRotation`, `PARASITE_GAIN_PER_GRAZE_DAY`, `PARASITE_DECAY_PER_REST_DAY`, `PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`), `species-husbandry.ts` (`SPECIES_CHORES`, `performSpeciesChore`, `speciesChoreAlerts`, `advanceSpeciesChoresNight`), `livestock-husbandry.ts` (`lamenessScoreForHerd`, `LAMENESS_SCORE_CAP`, `LAMENESS_CULL_SCORE`, `LAMENESS_HEALTH_PENALTY`, `fleeceConditionGrade`, `daysSinceShearFor`, `applyPenRemediation`, `PEN_REMEDIATION_FEE_CENTS`), `livestock-nutrition.ts` (`applyMineralTick`, `supplementMinerals`, `deriveMineralDeficiencies`, `COPPER_DOSING_PER_HEAD_CAP`, `MAX_COPPER_DOSE_STAMPS`, `COPPER_POISONING_MORTALITY_SHARE`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`), `animal-enterprises.ts` (`shearWool`, `woolGradeForHerd`, `WOOL_KG_PER_HEAD`), `livestock-processing.ts` (`sheepCarcassGrade`, `sheepCarcassGradeForHerd`, `processorDeliveryAcceptance`, `cullSettlementCents`, `auctionSale`), `livestock-sale-gate.ts` (`livestockSaleGate`, `livestockSaleEnablingTool`, `LIVESTOCK_SALE_GATE_CODES`), `livestock-disease.ts` (`pathogensForHerd`, `advanceHerdDisease`, `herdQuarantined`, `vaccinateHerd`, `neighbourIntroductionMultiplier`), `predation.ts` (`predationRisk`, `predationRiskView`, `assignGuardian`, `advancePredationNight`, `checkBarnHygiene`, `chooseDisposalMethod`, `DISPOSAL_METHODS`), `livestock-cohorts.ts` (`cullClassForHerd`), `ledger.ts` (`postLedgerEntry`), `scoring.ts` (`computeNav`, `forcedLiquidationNav`, `scoreFarmRun`), `clock.ts` (`advancePhase`), `observe.ts` (`buildObservation`).
- Confirmed live callers for every renewal anchor: `fleeceConditionGrade` in `animal-enterprises.ts#woolGradeForHerd`; `lamenessScoreForHerd` in `herdDiscipline`; `sheepCarcassGradeForHerd` in `markets.ts`, `animal-care.ts`, `registry-livestock-depth.ts`; `neighbourIntroductionMultiplier` in `livestock-tick.ts`; `checkBarnHygiene` in `tools/registry/predation.ts#manage_predation`. Confirmed `applyPenRemediation` has no tool/Night/observation caller (helper-only).

## Symbols verified (definition plus at least one live caller each)

`grazePaddock`, `restPaddockGrowth`, `checkRotation`, `performSpeciesChore`, `speciesChoreAlerts`, `advanceSpeciesChoresNight`, `lamenessScoreForHerd`, `fleeceConditionGrade`, `daysSinceShearFor`, `checkBarnHygiene`, `applyMineralTick`, `assess_copper_risk` (tool), `shearWool`, `woolGradeForHerd`, `sheepCarcassGrade`, `sheepCarcassGradeForHerd`, `cullClassForHerd`, `processorDeliveryAcceptance`, `cullSettlementCents`, `auctionSale`, `livestockSaleGate`, `livestockSaleEnablingTool`, `advanceHerdDisease`, `herdQuarantined`, `vaccinateHerd`, `neighbourIntroductionMultiplier`, `predationRisk`, `predationRiskView`, `advancePredationNight`, `chooseDisposalMethod`, `settleMortality`, `advanceHerdForTick`, `postLedgerEntry`, `computeNav`, `buildObservation`, `domainObservationAlerts`, `recordCareTask`, `careStatus`, `uniqueNoticeId`, `removeHeadAndValue`, `advancePhase`.

## Year-boundary and replay assertions

- `advancePhase` rolls the calendar with no reset of health, care ages, copper stamps, withdrawal, quarantine, parasite score, shear year, wool grade history, mortality debt or predation history: source-verified structurally.
- A ewe culled or replaced gets a fresh id; disease/copper stamps retire with the old herd (documented transfer only via health-stamp migration): source-verified.
- Seed/ruleset identity: seeds 1/2/3, `standard` ruleset, 365-day horizon (730 for multi-year memory) recorded as identity only; determinism follows the seeded streams but was not executed.

## Unverified items

- No runtime probe, so dispatch success, actual NAV figures, profitability, and lived timing of alerts are unverified by construction.
- Fire/spill consequences are absent from source; no claim about their behavior is made beyond the recorded gap.
- Per-ewe copper state above the 100-head attribution cap is unavailable by design; group-level effects are the verified fallback.
