# Verification - `nutritionist`

## Audit parameters (fixed)

| Parameter | Value |
|---|---|
| Seed | `farmbench-audit-nutritionist-01` |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig` forces the sole ruleset) |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), default home-place farm |
| Livestock detail | `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail` default) |
| Horizon | 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Runtime probe | none - **not re-probed**; no operator authorization |

## Evidence classes

- **source-verified** - read from current source in `src/` and cited by file/symbol/line.
- **committed-artifact** - read from a committed artifact (test file, reference manifest or
  tool manifest) that may predate the current source; used as dated evidence only.
- **runtime-probed** - executed at runtime. **None in this report.**
- **historical** - an earlier report or prompt note; used only for vocabulary, never for
  current status.

A source-only audit can prove a defect or an impossibility (for example, an unregistered
result code or a ration that cannot reach completeness); it cannot prove that a dispatcher
path succeeds at runtime. No runtime success is claimed.

## Design documents read

All non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`:
architecture, simulation, scheduler, livestock, livestock-systems, information-programs,
finance, finance-night, community-welfare, tool-catalog, tool-domains, tool-plumbing,
tools, invariants, scoring, state-model, state-seams, error-model, glossary, lat (index),
design-decisions, nutrient-herd-detail, enterprise-economics, season-workflows,
agent-memory, api-barrels, catalog, catalog-domains, catalog-loaders, cli-and-operations,
cli-commands, compliance-trade, core-primitives, crop-operations, crops, engine-support,
environmental-systems, events-markets, flowers, land-water, machinery-labor,
marketing-channels, operator-dashboard, persistence, persistence-formats,
precision-agronomy, providers, public-api, runner-internals, runner-scripts,
scripts-and-tooling, spatial-internals, spatial-realism, testing, validity,
validity-evidence, weather and web-client.

Relevant design anchors: `information-programs.md#Professional consultations` (specialist
catalog, topics, brief quality, reliability stream, suggestion set, reply lag),
`livestock-systems.md#Nutrition and growth` (rations, FCR, minerals, copper),
`scheduler.md#Contractor service contracts` (the `applyNutritionistAdvice` summary),
`finance.md`/`finance-night.md` (ledger and Night order), `community-welfare.md#Counterparty
reputation`, and `tool-catalog.md`/`tool-domains.md`/`tool-plumbing.md` (tool surface).

## Source traced

Engine and tools:

- `src/farmbench/engine/consultation.ts` - `SPECIALISTS`, `SPECIALIST_TOPICS`,
  `CONSULT_TOPICS`, `CONSULT_SUGGESTIONS`, `CONFIDENT_CONSULT_SUGGESTIONS`,
  `MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`, `MIN_BRIEF_CHARS`,
  `STALE_ADVICE_DAYS`, `requestConsultation`, `advanceConsultationNight`,
  `applyNutritionistAdvice`, `resolveSecondOpinion`, `consultEnablingTool`,
  `consultationIsFresh`, `consultationAlerts`, `cancelConsultation`,
  `nutritionistConsultStanding`.
- `src/farmbench/tools/registry/consultation.ts` - `consultationToolEntries`,
  `CONSULTATION_TOOL_ALIASES`, `consultationAliasToolEntries`.
- `src/farmbench/tools/registry.ts` - registry assembly, `TOOL_BY_NAME`,
  `providerVisibleTools`, `availableToolsForState`, `findTool`, `exportToolSchemas`,
  `CONDITIONAL_REQUIRED_TOOL_ARGS`.
- `src/farmbench/tools/tool-codes.ts` - `TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`,
  `requireToolResultCode`, `isKnownToolCode`.
- `src/farmbench/runner/dispatcher.ts` - handler invocation and unregistered-code
  classification (lines 1555-1588, 1709-1713).
- `src/farmbench/runner/tool-validation.ts` - `validateToolArgs`.
- `src/farmbench/engine/livestock-nutrition.ts` - `assessCopperPoisoning`,
  `assessCopperRisk`, `copperSpeciesTolerance`, `supplementMinerals`,
  `mineralBalancingDose`, `applyMineralTick`, `deriveMineralDeficiencies`.
- `src/farmbench/engine/livestock-ration.ts` - `SPECIES_RATIONS`, `TMR_COMPONENTS`,
  `evaluateRation`, `RATION_TRANSITION_DAYS`, `rationSwitchPenalty`.
- `src/farmbench/engine/livestock-husbandry.ts` - ration discipline in `herdDiscipline`.
- `src/farmbench/engine/livestock-tick.ts` - mineral tick, feed reserve consumption,
  FCR gain path.
- `src/farmbench/engine/livestock-tick-helpers.ts` - deficiency health penalty, feed
  sufficiency.
- `src/farmbench/engine/livestock.ts` - feed reserve consumption.
- `src/farmbench/engine/livestock-movements.ts` - `resolveMaterialVectorExposure`
  (dangling feed-lot id is tolerated).
- `src/farmbench/engine/reputation.ts` - `COUNTERPARTY`, score bounds, `adjustReputation`,
  `reputationServiceFeeMultiplier`, `reputationTermsMultiplier`.
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts` -
  consultation alerts fan-in, herd decision projection, ration projection, copper and
  mineral alerts, `NOTICE_TOOL_BY_CODE`.
- `src/farmbench/engine/finance-system.ts` - `advanceConsultationNight` in the Night
  composer.
- `src/farmbench/engine/ledger.ts` - `CHART_OF_ACCOUNTS`, `postLedgerEntry`,
  `accountBalanceCents`.
- `src/farmbench/engine/scoring.ts` - `collectRawSums` counts herd feed reserve in the
  inventory NAV bucket; `scoreFarmRun`.
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts` -
  `assertConsultationState` in the hub.
- `src/farmbench/engine/info-network.ts` - `PUBLISHED_ADVICE_SOURCES` including
  `extension_bulletin`.
- `src/farmbench/core/rng.ts` - `RNG_STREAMS` includes `consult.reliability`.
- `src/farmbench/tools/registry/w3-read-tools.ts` - `assess_copper_risk` read tool.

Catalog data:

- `src/farmbench/catalog/data/products/feed.json` - feed base prices used for the
  economic bound (max eligible ration feed price is `sheep-mineral` at 240 c/kg).

Committed artifacts:

- `tests/unit/entity-readiness/contractors-nutritionist.test.ts` (NUT-001..NUT-008)
- `tests/consultation-conflict.test.ts`
- `tests/unit/contractfixes-consultation.test.ts`
- `tests/consultation-alias.test.ts`
- `docs/reference/tools/observe-8.json` (published `manage_consultation` schema)

These are dated artifacts. Where one contradicts current source (NUT-L8), the source is
reported as current and the artifact as stale.

## Checks performed

1. Specialist profile and topic routing compared field by field against the prompt.
2. Tool exposure: one canonical entry, one alias, no duplicate names, provider schema
   keys, phase and availability predicates, alias resolution.
3. Booking gates exercised by code reading in order: specialist, topic vocabulary,
   topic scope, livestock-for-health, brief floor, request key, duplicate brief, annual
   shared cap, per-specialist cap, cash, arrival horizon, retention prune, ledger post.
4. Reply path: arrival predicate, isolated RNG stream and coordinate, confidence
   formula, bias shift, suggestion bound, conflict disclosure, notice id, reputation.
5. Apply path: preconditions, conflict hold, herd selection, lot selection, copper
   assessment, feed/value transfer, ration write, mineral clearing, idempotency.
6. Failure-path classification: every code returned by the consultation handlers
   compared with `TOOL_RESULT_CODES` and the dispatcher's unknown-code branch.
7. Settlement: fee posting once, no reply charge, cancel refund/forfeit, NAV treatment
   of the feed transfer.
8. Standing: persistence, writers, readers and economic consumers.
9. Observation: alert fields, notice mapping, expired-state coverage.
10. Invariants: consultation record checks and their gaps.
11. Economic arithmetic: fee versus the maximum direct feed transfer and the ration
    output multiplier (see stage 13).

## Not run

- No `bun test`, no aggregate check chain, no lint/typecheck.
- No live model provider.
- No authorized fixed-seed dispatcher probe, replay or reference-year run.
- No runtime execution of any kind.

Runtime behaviour (dispatcher admission, Night resolution on a real clock, actual ration
multiplier, actual NAV) is therefore marked **not re-probed**. The source-derived
conclusions in this report do not depend on a runtime claim.

## Limitations

- The economic result is an arithmetic bound, not a measured season.
- Line numbers cite the current working tree and may drift.
- The `realism_v1` ruleset is the only ruleset; earlier reports' `standard` label is
  historical.
- Prior finding ids (NUT-001..NUT-008, NUT-A1/A2, S-01..S-04) are treated as historical.
  Two prompt notes were re-derived and confirmed: cancellation applies `-1` standing for
  the nutritionist, and the copper gate is live on the ration application path.

## Claim-to-evidence ledger

| Claim | Evidence | Class |
|---|---|---|
| Nutritionist profile is 12,000 c / 2 d / 0.82 / 0.10 / conflict / nutrition | `consultation.ts:53-60`, `165` | source-verified |
| Fee posts once to `professional_fees` | `consultation.ts:523-539`; `ledger.ts:117`; `finance-system.ts:184` (no reply posting) | source-verified |
| Reply is lagged and stream-isolated | `consultation.ts:600-620`; `rng.ts:82` | source-verified |
| Reply does not change herd/feed state | `consultation.ts:593-788`; only apply caller at `registry/consultation.ts:286` | source-verified |
| `SECOND_OPINION_REQUIRED` and `COPPER_RISK` are unregistered | `consultation.ts:884,944`; `tool-codes.ts` (no match); `dispatcher.ts:1575-1588` | source-verified |
| Nutrition advice advertises crop tools | `consultation.ts:1186-1199`, `1488`; `registry/consultation.ts:264` | source-verified |
| Dairy ration cannot be complete through apply | `consultation.ts:924-927`; `livestock-ration.ts:84-97`, `240-280` | source-verified |
| Feed transfer is NAV-neutral | `consultation.ts:1000-1045`; `scoring.ts:771-778` | source-verified |
| Direct feed transfer <= 2,760 c at catalog base | `feed.json` prices; `consultation.ts:978-983` (8 kg per lot, 3 lots) | source-verified arithmetic |
| Second opinion always clears | `info-network.ts:62-71`; `consultation.ts:1144-1166` | source-verified arithmetic |
| Standing is write-only | `consultation.ts:1657-1668`; `registry/consultation.ts:252`; `reputation.ts:465-474` | source-verified |
| Expiry is not enforced at apply | `consultation.ts:840-1060` (no `consultationIsFresh`) | source-verified |
| Committed alias identity assertion cannot hold | `contractors-nutritionist.test.ts:425`; `registry.ts:1001-1006` | source-verified + committed-artifact |
