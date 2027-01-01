# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime dispatcher probe, `bun test`, or full check chain was run.

## Probe frame (recorded, not executed)

- Seed: `contractors-nutritionist`
- Ruleset: `realism_v1` (the single mode fixed by
  `src/farmbench/engine/run-config.ts#resolveRunConfig`; `lat.md/livestock.md`
  records that the CLI exposes no ruleset/detail switch)
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState` over
  `loadCatalogBundle()`, plus dairy herd `H-NA` (20 head) and kg feed lots
  `hay`, `silage`, `cattle-grain`, `mineral-mix`
- Horizon: 365 days / 1,460 ticks (one crop year, `yearIndex = 0`, days 1..365)

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#SPECIALISTS` | yes | yes | yes | 14 |
| `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` | yes | yes | yes | 5 |
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | 5 |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk` | yes | yes | yes | 10 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 129 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 |

## Additional symbols traced in this pass

| Symbol | Role in the nutritionist loop |
|---|---|
| `consultation.ts#applyNutritionistAdvice` | `manage_consultation action=apply_advice` handler |
| `consultation.ts#resolveSecondOpinion` | `resolve_second_opinion` recovery path |
| `consultation.ts#consultEnablingTool` | observation/status next-tool hint |
| `consultation.ts#consultationAlerts` | observation alerts for pending/ready/expired consults |
| `consultation.ts#cancelConsultation` | pre-arrival refund / post-arrival forfeiture |
| `consultation.ts#nutritionistConsultStanding` | status standing readout |
| `tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES` | `request_consultation` → `manage_consultation` |
| `tools/registry/consultation.ts#consultationAliasToolEntries` | provider-visible alias schema |
| `engine/state/invariants-extra.ts#assertConsultationState` | consultation seam invariants |
| `engine/finance-system.ts#createFinanceSystem` | Night caller of `advanceConsultationNight` |
| `engine/observe-views.ts#buildObservationTail` | merges `consultationAlerts` into observation |
| `engine/observe-alerts.ts#noticeEnablingTool` | `CONSULT_REPLY_READY` → `manage_consultation` |
| `engine/livestock-nutrition.ts#applyMineralTick` | consumes `herd.minerals.inventoryKg` |
| `tools/livestock/registry-livestock-followups.ts#supplementMinerals` | only writer of `herd.minerals.inventoryKg` |
| `engine/livestock-ration.ts#assessFeedHazard` | feed hazard gate reused by `applyNutritionistAdvice` |
| `engine/livestock-ration.ts#evaluateRation` | ration completeness authority |
| `tools/registry/w3-read-tools.ts#assess_copper_risk` | dry-run copper-toxicity read tool |

## Cited source files

- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/livestock-nutrition.ts` — present
- `src/farmbench/engine/livestock-ration.ts` — present
- `src/farmbench/engine/livestock-husbandry.ts` — present
- `src/farmbench/engine/livestock-tick.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/consultation.ts` — present
- `src/farmbench/tools/registry/w3-read-tools.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/engine/livestock-constants.ts` — present
- `src/farmbench/engine/machinery.ts`, `coop-system.ts`,
  `tools/registry/machinery/hire-contractor.ts` (post-remediation changed files) —
  present, no nutritionist-path coupling found beyond shared reputation constants

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/information-programs.md#Professional consultations` | yes |
| `lat.md/livestock-systems.md#Nutrition and growth` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md#Disease and health` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/error-model.md` | yes |

## Source-derived deterministic checks (not runtime probes)

These are pure computations over current source, used to resolve contradictory
committed artifacts:

1. `uniform('contractors-nutritionist', 'consult.reliability', 3,
   'reply:CONSULT-0-1-0', 0)` = `0.07458023756438681`.
   With `briefQuality = 1`: `confidence = 0.635`, `actionDraw = 0`,
   `index = 0` → `treat` → conflicted nutrition rewrite →
   `seek_second_opinion`.
2. `validateToolArgs(manage_consultation, { action: 'apply_advice' })` returns
   `ok: false` because `CONDITIONAL_REQUIRED_TOOL_ARGS.manage_consultation`
   requires `consultationId|id|requestId` for `apply_advice` (NUT-L3 matches).
3. `exportToolSchemas()` includes `manage_consultation`,
   `request_consultation` and `consult_union_rep`; `providerVisibleTools()`
   reports the same three consultation names.

## Committed-artifact / source drift

| Test | Assertion | Current source |
|---|---|---|
| `tests/unit/entity-readiness/contractors-nutritionist.test.ts` NUT-002 positive | resolved conflicted nutrition reply is **not** `seek_second_opinion` | the same deterministic reply is `seek_second_opinion` (see check 1 and NUT-H3) |
| `tests/unit/entity-readiness/contractors-nutritionist.test.ts` NUT-H3 | resolved conflicted nutrition reply **is** `seek_second_opinion` | matches current source |
| `tests/unit/entity-readiness/contractors-nutritionist.test.ts` NUT-001 negative (copper) | `applyNutritionistAdvice` returns `COPPER_RISK` | conflict gate returns `SECOND_OPINION_REQUIRED` first; even without it the sheep card excludes `mineral-mix` (NUTR-04) |
| `tests/unit/entity-readiness/contractors-nutritionist.test.ts` `actionableNutritionReply` | mutates a resolved record to `change_plan` + cleared second opinion | no dispatcher sequence produces that state (NUTR-01) |

## Summary

- Prompt source anchors checked: 16; missing: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime probes: 0 (no operator authorization).
- Findings open: 9 (1 High, 4 Medium, 4 Low).
- Previously noted resolved items confirmed in source: `S-02`
  (`cancelConsultation` applies `-1` for `nutritionist`); alias schema exists
  (`request_consultation`); ready-advice alerts and `CONSULT_REPLY_READY`
  notices exist; cancellation posts `CONSULTATION_CANCELLED` plus a `losses`
  debit when forfeited.

---

## Post-implementation verification (2026-12-31)

The original audit verification above is preserved. After implementing
NUTR-01..NUTR-09, the following narrow checks were run against the current
tree.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-nutritionist.test.ts` | 43 pass, 0 fail (202 expect calls) |
| `bun test tests/consultation-conflict.test.ts tests/unit/contractfixes-consultation.test.ts` | 14 pass, 0 fail |
| `bun test tests/consultation-alias.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/w3-read-tools.test.ts tests/consultation-conflict.test.ts` | 19 pass, 0 fail |
| `bunx biome check <touched files>` | clean |
| `bunx lat check` | 298 pre-existing repo-wide errors; none in `lat.md/information-programs.md` (edited section clean) |
| scoped `tsc --noEmit` (temporary tsconfig) | timed out at 150s (environment-limited); no type errors reported before timeout |

Touched source files: `src/farmbench/engine/consultation.ts`,
`src/farmbench/engine/state/invariants-extra.ts`,
`src/farmbench/tools/registry/consultation.ts`,
`src/farmbench/tools/registry/w3-read-tools.ts`,
`lat.md/information-programs.md`.
Touched tests: `tests/unit/entity-readiness/contractors-nutritionist.test.ts`,
`tests/consultation-conflict.test.ts`,
`tests/unit/contractfixes-consultation.test.ts`.

New regression coverage in the entity-readiness test file:
`NUTR-01` (real book → resolve → second opinion → apply),
`NUTR-02` (mineral reserve supply and no-seam layer),
`NUTR-03` (explicit herd target, unknown/ambiguous rejection),
`NUTR-04` (sheep mineral-mix `COPPER_RISK` + `assess_copper_risk`
recommendation), `NUTR-05` (`advisoryBasis` and state-shaped confidence/plan),
`NUTR-06` (status effective fee), `NUTR-07` (non-actionable no-op with no
inventory), `NUTR-08` (re-ask after resolved second opinion).
