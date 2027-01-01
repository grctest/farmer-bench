# Verification

Re-derivation pass on 2026-12-29 against the current `src/` and `lat.md/`
trees. No runtime probe was executed; no test suite, check chain or live model
provider was run.

## Method

1. Read the design-doc set named by the prompt: `lat.md/livestock-systems.md`,
   `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`,
   `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`,
   `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`,
   `lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and
   `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**` and
   `lat.md/.cache/**` were not read.
2. Followed the live chain: `TOOL_REGISTRY` / `availableToolsForState` /
   `exportToolSchemas` / `validateToolArgs` / `normalizeToolArgKeys` /
   `invokeTool` → handler → engine mutation → Night/scheduler → observation →
   ledger/scoring → invariants.
3. Re-derived every finding from the current source; prior reports were not
   treated as current status.
4. Recorded evidence class on every material claim:
   - `source-verified` — read from current `src/`/`lat.md/` in this pass.
   - `committed-artifact` — none used for status.
   - `runtime-probed` — none.
   - `historical` — prior audit content was not relied upon.

## Run model recorded

| Field | Value |
|---|---|
| Seed | `1` (planned; no draw consumed) |
| Ruleset | `realism_v1`, `livestock.detail: 'individual'` (`run-config.ts:131,236`) |
| Opening | canonical `standard` (`buildStartingState`): layer herd `H-001` (60 head, 48,000 c), cash 10,000,000 c, operating line 5,000,000 c, one management-zone field (`scenario.ts:80-219`) |
| Active domains | `livestock` present from opening; predation/herd-health/movement unlock on the herd |
| Horizon | 365 days × 4 phases = 1,460 ticks |

## Prompt source anchors (all present, exported)

All 39 symbol anchors named in the prompt resolve in the current tree, and all
20 cited source files exist:

| Anchor | Present | Exported |
|---|---|---|
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | yes | yes |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` | yes | yes |
| `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` | yes | yes |
| `src/farmbench/tools/registry/predation.ts#predationToolEntries` | yes | yes |
| `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS` | yes | yes |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | yes | yes |
| `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` | yes | yes |
| `src/farmbench/engine/livestock-disease.ts#herdQuarantined` | yes | yes |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes |
| `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | yes |
| `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` | yes | yes |
| `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | yes | yes |
| `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS` | yes | yes |
| `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` | yes | yes |
| `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | yes | yes |
| `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` | yes | yes |
| `src/farmbench/engine/livestock-reportable.ts#DEPOPULATION_INDEMNITY_RATE` | yes | yes |
| `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` | yes | yes |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes |
| `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | yes | yes |
| `src/farmbench/engine/livestock-movements.ts#certificateForHerd` | yes | yes |
| `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes |
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes |
| `src/farmbench/engine/livestock-health.ts#recordTreatment` | yes | yes |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes |
| `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` | yes | yes |
| `src/farmbench/engine/predation.ts#checkBarnHygiene` | yes | yes |
| `src/farmbench/engine/predation.ts#installPredatorControl` | yes | yes |
| `src/farmbench/engine/predation.ts#chooseDisposalMethod` | yes | yes |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | yes | yes |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes |

Additional symbols checked and present (used by the findings and traces):
`liveHeadSaleGateBlock`, `rehome_livestock` (`animal-care.ts`),
`preserve purchaseOnFile` / `movementEvasionFromHerd` / `activeMaterialVectorEpisode`
(`livestock-movements.ts`), `recordDiseaseControlZone`,
`advanceDiseaseControlZonesNight`, `insideStandstillRadius`,
`insideControlZone`, `standstillStatus`, `isNotifiablePathogen`
(`livestock-reportable.ts`), `LIVESTOCK_SALE_GATE_CODES`,
`livestockSaleEnablingTool`, `postEvasionFine`,
`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (`livestock-sale-gate.ts`),
`arrivalStandstill`, `ARRIVAL_STANDSTILL_DAYS` (`livestock-husbandry.ts`),
`removeHeadAndValue`, `livestockWriteOffEntries` (`livestock-value.ts`),
`HEALTH_TASKS` / `scheduleHealthProgramme` / `runHealthDiagnostic` /
`healthProgrammeCoverage` (`herd-health-programme.ts`), `CARE_TASK_SPECS`
(`care.ts`), `PREDATOR_CONTROLS` / `DISPOSAL_METHODS` /
`BARN_HYGIENE_COST_CENTS` / `advancePredationNight` / `registerPredation` /
`assignGuardian` (`predation.ts`), `penSeirPrevalencePct`
(`livestock-detail-tick.ts`), `withinHerdMortalityFor` (`livestock-tick.ts`),
`assertLivestock` / `assertPredationState` (`invariants-livestock.ts`),
`endedYearIndex` (`state/foundation-seams.ts`).

## lat.md references resolved

All 11 prompt design docs resolve: `livestock-systems.md`, `livestock.md`,
`nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`,
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`,
`lat.md`, `provenance-integrity.md`. Also read `README.md` and `CHANGELOG.md`.

## What was not run

- `bun test` — not run.
- Full check chain / lint / typecheck — not run.
- Live model provider — not run.
- Fixed-seed public-dispatcher probe — not run (no explicit operator
  authorization was granted, per the prompt's gate).

## Claim accounting

- All stage verdicts and findings are `source-verified` only.
- The economic figures in [profit.md](profit.md) are source-derived arithmetic
  from published constants; they are not a runtime profit claim and do not
  rely on seed 1.
- No `src/`, test, catalog, config or `lat.md/` file was modified.
- `prior/` and `probes/` do not exist in this folder and were not created.


---

## Implementation verification (2026-12-30)

Commands run after implementing BD-1..BD-8, with exact results:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-biosecurity-disease-farmer.test.ts` | 15 pass, 0 fail (58 expects) — BD-1..BD-8 positive and negative regressions |
| `bun test tests/unit/w2-sale-gates.test.ts tests/unit/engine/e2-husbandry-followups.test.ts` | 17 pass, 2 fail — both failures are pre-existing unrelated (waterQuality fixture 0.95→0.188; apiary harvest chainAudit) |
| `bun test tests/unit/tools/w1b-livestock-tool-fixes.test.ts tests/unit/engine/enh-slice-01.test.ts` | 19 pass, 2 fail — both failures are pre-existing unrelated (`rationId` missing from the provider fallback schema; `PARLOR_OVER_CAPACITY` on the kg-milk collect test) |
| `bun test tests/unit/entity-readiness/animals-swine.test.ts tests/unit/entity-readiness/animals-broiler-consequences.test.ts` | 57 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler.test.ts` | 35 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-01.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/predation.test.ts tests/unit/engine/seasonal-predation-readiness.test.ts` | 24 pass, 0 fail |
| `bunx biome check <touched src + test files>` | No diagnostics on the edited hunks; two pre-existing unrelated diagnostics remain from concurrent edits (`animal-care.ts:2180` unused variable, `registry-livestock-sales.ts` import formatting) |
| `bunx biome check tests/unit/agent-readiness-v6-biosecurity-disease-farmer.test.ts` | 0 errors after formatting |

Note on the two unrelated failing tests: both were reported in files shared with
concurrent work (water quality and apiary harvest; provider schema fallback and
dairy parlour capacity) and do not exercise any of the BD fixes. Targeted
biosecurity tests all pass.

No `lat.md/` claim was invalidated by the implementation (the docs describe the
pre-existing gates, not the previously missing evidence/species conditions).
