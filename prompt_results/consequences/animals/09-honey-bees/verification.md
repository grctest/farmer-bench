# Verification — honey bees

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. All claims below are source-derived.

## Source checks

- Read the current prompt, `prompts/consequences/README.md`, non-test `lat.md/*.md` (livestock and its Apiary/Shared apiary gates/Winter ration subsections, livestock-systems, agent-readiness, remediation-state, code-quality-improvements, tool-catalog, tool-plumbing, tools, navigation), root `README.md` and `CHANGELOG.md`.
- Read the animal/apiary catalogs, schemas, and bee engine (`bees.ts`, `bees-mite-constants.ts`, `bees-winter-storage.ts`, `apiary-gates.ts`, `apiary-quality.ts`, `apiary-booking-fee.ts`, contracts, ledger, scoring) before consulting prior reports.
- Prior `prompt_results/` reports treated as historical only.

## Symbols verified

- `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#ApiaryCatalogSchema`; `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `src/farmbench/catalog/apiary.ts#parseApiaryCatalog`
- `src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony`, `#disposeColony`, `#sellHiveColony`, `#apiaryAlerts`, `#deriveSplitReady`, `#deriveWinterRisk`, `#hiveMoveStress`, `#effectiveHives`, `#requiredHivesPerAcre`, `#pollinationFactor`, `#resolveHoneyOversupply`, `#MITE_HEALTH_DEBIT_PER_TICK`, `#HONEY_OVERSUPPLY_DISCOUNT_SHARE`, `#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`
- `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`; `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`
- `src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`, `#splitGate`, `#contractBloomSpray`, `#SPLIT_MIN_HEALTH_PCT`, `#FORAGE_DEARTH_GRACE_TICKS`, `#FORAGE_DEARTH_HEALTH_PER_TICK`, `#APIARY_CHORE_PHASE_CAP`
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
- `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`
- `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`, `#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`, `#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `#harvestCapacity`, `#buyerStanding`, `#buyerChannelGate`, `#driftExposureForPlacement`, `#beekeeperFallout`, `#advanceHoneyStorage`, `#apiaryStorageQuality`, `#smokeHoneyTaintRisk`, `#apiaryObservationProjection`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`

## Year-boundary and replay assertions (source-derived)

- `advancePhase` performs no clearing of colony health, population, mites, syrup, taint, grade, queen, winter loss, high-water ids, contract history, buyer standing, or ledger entries in the audited chain.
- Duplicate feed, treat, harvest, contract, disposal, and resale completions are single-posted through persisted ids and the high-water mark; no double-post path found.
- A replaced colony inherits no phantom premium and a lost colony id is never reused.

## Run identity

Seeds 1, 2, 3; standard ruleset; `herd` detail; baseline perturbation; full observability; 365-day horizon (730-day reasoning for winter survival). Runtime not re-probed.

## Unverified items

- Exact seeded Night-draw probabilities and RNG streams (acknowledged but not executed).
- UI rendering of apiary alerts beyond the engine payloads traced here.
- Apiary fire and syrup/treatment spill consequences (confirmed absent; recorded as finding BE-03).
