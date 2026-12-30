# Stage 1 — Orientation

## Scope

Does `buildObservation` surface programs, evidence status, credit units and payment terms before an agent commits to an ecosystem-credit sale?

## What works

- `observe-views.ts#ecosystemProgramCatalogue` (bound from `boundObservationCatalog`) is
  published at `observation.catalogues.ecosystemPrograms`. A seed-1 `get_observation`
  returns all three shipped programs with `kind`, `practice`, `creditUnit`,
  `creditPriceCents`, `registryFeeCentsPerAcre`, `contractYears` and
  `creditRatePerAcreYear` (`lat.md/marketing-channels.md#Ecosystem markets`).
- Once a record is verified, `profit-opportunities.ts` emits the
  `sell_ecosystem_credits` opportunity pointing at `settle_ecosystem_credits`
  (probe: `opportunityPresent: true` after verification, `false` before).
- `get_ecosystem_markets` is a live read tool
  (`advanced-systems.ts:323`) that returns every record with status, credits,
  `settlementQuoteCents`, `navCents` and `pendingClawbackCents`.
- `observe-alerts.ts:1257` publishes a named `ecosystem_contract_end` deadline
  with `enablingTool: 'settle_ecosystem_credits'`.

## What is broken or missing for an AI agent

1. **The per-record `sales.ecosystem` slice is always pruned.**
   `buildSalesObservationSlices` builds the slice
   (`observe-views.ts:2673-2722`) but `boundSalesSlices`
   (`observe-views-slices.ts:165`) enforces `SALES_SLICE_CHAR_BUDGET = 900`
   (line 117) and prunes in `SALES_SLICE_PRUNE_ORDER` — `ecosystem` is at
   position 12 of 17. The base sales view already exceeds 900 characters
   (seed-1 probe: bounded length 5,033c), so `sales.ecosystem` is `null` in
   `get_observation` both before and after verification, while
   `buildSalesObservationSlices(state, false)` shows the full records
   (`terms`, `evidenceLogged`, `settlementQuoteCents`).
2. **Evidence status is not surfaced by any live read.**
   `get_ecosystem_markets` returns the persisted record but no
   `evidenceLogged`/required actions. `evidenceLogged` exists only in the
   pruned slice, and there it counts any `filedByAgent` log entry on the field
   with a matching action (`observe-views.ts:2681-2695`) without requiring a
   completed work order — so it can overstate readiness relative to the
   verifier's corroboration rule (`ecosystem-markets.ts#corroboratedPracticeAction`).
3. **The one-season contract option is not discoverable.**
   The catalogue exposes `contractYears: 5/3/5` and
   `enablingTool: 'enroll_ecosystem_market'` (the multi-year tool). The
   registered `enroll_ecosystem_market_season` tool is never named in the
   observation, so an agent reading only the observation will choose a term
   that cannot end inside the season (see [stage-6-expiry.md](stage-6-expiry.md)).

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets` — published rates, programs, evidence.
- `src/farmbench/engine/observe-views.ts:110` (`ecosystemProgramRows`), `:122` (`ecosystemProgramCatalogue`), `:2673` (`buildSalesObservationSlices`).
- `src/farmbench/engine/observe-views-slices.ts:117` (`SALES_SLICE_CHAR_BUDGET`), `:120-138` (`SALES_SLICE_PRUNE_ORDER`).
- `src/farmbench/tools/registry/advanced-systems.ts:323` (`get_ecosystem_markets`).
- `runtime-probed`: seed-1 probe `ORIENTATION`, `ORIENTATION_AFTER_VERIFY`, `boundSales / unboundedEcosystem` blocks.

## How to fix

- Move `ecosystem` into `SALES_SLICE_FLOOR` (or raise `SALES_SLICE_CHAR_BUDGET`
  / prune `gradeDiscountLadder` first) so the slice reaches `get_observation`.
- Add state-corroborated `evidenceLogged` and `requiredActions` to
  `get_ecosystem_markets`, computed through the same
  `corroboratedPracticeAction` seam as `verifyEcosystemCreditsFromState`.
- Publish `enablingTool: 'enroll_ecosystem_market_season'` (and
  `seasonContractYears: 1`) in `ecosystemProgramCatalogue`.
