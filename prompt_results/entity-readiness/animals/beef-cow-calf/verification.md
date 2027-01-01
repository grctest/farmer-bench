# Verification

Static verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe, `bun test`, full check chain, or live model provider was run.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Every claim; each cites a file path + symbol read in this pass. |
| `committed-artifact` | Not used as current proof; only noted where committed tests exist. |
| `runtime-probed` | None. No fixed-seed dispatcher probe was authorized/executed. |
| `historical` | Not used; prior stub report was overwritten. |

## Prompt-named symbol anchors

| Anchor | File present | Symbol present | Notes |
|---|---|---|---|
| `catalog/animals.ts#parseAnimalCatalog` | yes | yes | exported; validates animals + facilities |
| `tools/livestock/registry-livestock-sales.ts#buyLivestock` | yes | yes | exported; line 1943 |
| `tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | yes | `beef_cow_calf: 40` |
| `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | `beef_cow_calf: 40` |
| `engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | `beef_cow_calf: {hay, mineral-mix}` |
| `engine/livestock-ration.ts#evaluateRation` | yes | yes | line 195 |
| `engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | line 444 |
| `engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | line 936 |
| `engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | line 731 |
| `engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | yes | line 219 |
| `engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | yes | cow 450/2.5/283 |
| `engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | line 241 |
| `engine/livestock-genetics.ts#selectionIndex` | yes | yes | line 234 (advisory `selectMatings`) |
| `engine/livestock-genetics.ts#inbreedingCoefficient` | yes | yes | line 255 |
| `engine/livestock-nutrition.ts#giveColostrum` | yes | yes | line 465 |
| `engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | yes | yes | `2` |
| `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | beef 35/250/550/650 |
| `engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | |
| `engine/livestock-cohorts.ts#cullClassForHerd` | yes | yes | line 1525 |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | line 494 |
| `engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | line 1006 |
| `engine/livestock-health.ts#recordTreatment` | yes | yes | line 154 |
| `engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | line 185 |
| `engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | line 220 |
| `engine/livestock-welfare.ts#herdWelfare` | yes | yes | line 93 |
| `tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` | **no such declaration** | **import only** | live symbol is `engine/livestock/call-vet.ts#callVetLivestock`; action table key `call_vet` |
| `engine/care.ts#CARE_TASK_SPECS` | yes | yes | line 54 |
| `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes | line 46 |
| `engine/predation.ts#predationRisk` | yes | yes | line 376 |
| `engine/observe.ts#buildObservation` | yes | yes | line 5509 |
| `engine/tick.ts#runTick` | yes | yes | line 83 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | line 150 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | line 1408 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | line 256 |
| `engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | line 354 |
| `engine/livestock-breeding.ts#gestationLossProbability` | yes | yes | line 365 |
| `engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | line 168 |

Arithmetic checks (source-derived): `283 + 60 = 343` day calving interval;
`365 - 283 = 82` days of slack for in-year calving; four ~91-day phases per day
and gestation persists across them. These are arithmetic, not runtime proof.

## Source files inspected

- `src/farmbench/catalog/animals.ts`, `catalog/data/animals/animals.json`,
  `catalog/data/products/livestock.json`, `catalog/data/genetics/genetics.json`
- `src/farmbench/engine/livestock.ts`, `livestock-tick.ts`,
  `livestock-tick-helpers.ts`, `livestock-detail-tick.ts`, `livestock-breeding.ts`,
  `livestock-genetics.ts`, `livestock-growth.ts`, `livestock-cohorts.ts`,
  `livestock-ration.ts`, `livestock-nutrition.ts`, `livestock-health.ts`,
  `livestock-disease.ts`, `livestock-welfare.ts`, `livestock-husbandry.ts`,
  `livestock-sale-gate.ts`, `livestock-processing.ts`, `livestock-constants.ts`,
  `livestock/call-vet.ts`, `care.ts`, `routine-husbandry.ts`, `predation.ts`,
  `grazing.ts`, `housing-grazing.ts`, `manure-storage.ts`,
  `manure-application.ts`, `manure-management.ts`, `observe.ts`,
  `observe-alerts.ts`, `observe-views.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`,
  `state/invariants.ts`, `state/invariants-livestock.ts`, `scenario.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`,
  `registry-livestock-sales.ts`, `registry-livestock-husbandry.ts`,
  `registry-livestock-followups.ts`, `livestock.ts`,
  `tools/registry/housing.ts`, `quotes.ts`, `animal-care.ts`, `manure.ts`,
  `manure-storage.ts`, `registry.ts`, `input-schema-fallbacks.ts`,
  `tool-codes.ts`

All files present in the tree.

## lat.md references read

- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/catalog.md`, `catalog-loaders.md`, `catalog-domains.md`
- `lat.md/weather.md`
- `lat.md/scheduler.md`, `machinery-labor.md`
- `lat.md/marketing-channels.md`, `events-markets.md`, `finance.md`
- `lat.md/tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`

All present.

## Verification limits

- **No runtime probe**: no seed/ruleset/opening-scenario/horizon was fixed and
  no dispatcher call was executed. C-F2 (no fixed-seed proof of in-run calving)
  and the economic result remain unverified.
- **C-F4 caveat re-checked**: `get_calf_quote` now exists and is reachable
  (`quotes.ts:523`, registered in `quotesToolEntries`), so the "no pre-sale calf
  grade" caveat appears resolved at source level (F-05 notes the missing doc).
- The prompt's `#callVetLivestock` anchor is a module-import path, not an
  export (F-06).
- No source, test, catalog, config or `lat.md/` files were modified during this
  audit. `prior/` and `probes/` were not touched (absent).

## Implementation verification (2026-12-30)

Commands run from the repo root after implementing the findings:

- `bun test tests/unit/entity-readiness/animals-beef-cow-calf.test.ts` — **30
  pass, 0 fail** (includes new suites BC-14..BC-17 covering F-01..F-04, F-06..F-10).
- `bun test tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts`
  — **19 pass, 0 fail** (prior consequence regressions remain green, including
  the bought-beef maturity/sale-gate check after the purchase age was recorded).
- `bunx biome check` on all touched TypeScript files — **0 errors** (10
  pre-existing warnings in untouched lines).
- `bunx biome check src/farmbench/catalog/data/animals/animals.json` — clean.
- `lat check` — 235 pre-existing repo-wide errors; a grep of the output for the
  changed `lat.md/tool-catalog.md` links (`quotesToolEntries`,
  `cullQuoteForHerd`, `calfPreSaleQuote`) returned no match, so the added
  documentation introduces no new `lat` errors.
- Targeted adjacent suites inspected: `tests/unit/engine/herd-cohort-seam.test.ts`,
  `tests/unit/engine/livestock-breeding-health.test.ts`,
  `tests/unit/engine/livestock-husbandry-reproduction.test.ts`,
  `tests/unit/engine/livestock-cohorts.test.ts`,
  `tests/unit/entity-readiness/animals-swine.test.ts`,
  `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts`,
  `tests/unit/entity-readiness/animals-broiler.test.ts` — beef-relevant cases
  pass; failures observed in this shared worktree are in unrelated
  concurrent/unrelated areas (e.g. tool inventory list, prompt-file paths,
  dairy dry-off threshold) and are not caused by the beef changes.
- `bun run scripts/check-import-cycles.ts` — exit 0, no cycle output (the new
  `quotes.ts` -> `registry-livestock.ts` import adds no cycle).
- `bun run types` — attempted; `tsc --noEmit` did not complete inside the
  harness timeout (no error output was produced). A file-scoped tsc invocation
  also exceeded its timeout. The type changes are small and covered by the
  executing bun test suite; the full types gate could not be confirmed here.

Golden/reference artifacts were not regenerated. No fixed-seed 365-day
dispatcher probe was executed, so the economic result and C-F2 remain
unverified at runtime, as recorded above.

