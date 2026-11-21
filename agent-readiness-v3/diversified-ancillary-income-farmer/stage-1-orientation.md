# Stage 1 — Orientation

**Question:** can an agent see the diversified surface and the facts it needs before acting? Intent: `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises`, `lat.md/tool-catalog.md#Tool catalog#Info, compliance, and systems`, `lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy`, `lat.md/tools.md#Agent tools#Observations`.

## What works now

- `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, order 136, phase `*`) returns the `diversified` record, the published offering catalogue, `decommissionLiabilityCents`, and now an `energyEconomics` map carrying `capitalCentsPerAcre`, `annualRevenueCentsPerAcre`, `paybackYears` and `navDeltaCentsPerAcre` (`diversification.ts:213-236`). Seed-1 probe: solar `paybackYears: 7.5`, `navDeltaCentsPerAcre: -330000`. This publishes the ugly economics up front instead of hiding them.
- `get_upcoming_obligations` returns a horizon-sorted payable wall from `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`); seed-1 day 1 shows the 450,000¢ lease installment. The same items feed `Observation.cashFlow` (`lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy`).
- `get_nav_breakdown` is reachable via `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:777`); probe: total 26,586,000¢ with `obligations: 900000`.
- `get_non_crop_insurance` now reads the **enrolled** policy by `policyId` from `programsState.applications` via `findNonCropPolicy` instead of being a pure what-if calculator (`src/farmbench/tools/registry/insurance.ts:490-591`). Before enrollment a probe returns `UNKNOWN_POLICY`; after enrollment with no loss evidence it returns `NO_LOSS_RECORD` with the policy's `sumInsuredCents` (DA-6 status-calculator fix).
- `get_insurance_status` decodes and lists enrolled non-crop policies (`src/farmbench/engine/observe.ts:1045-1099`, `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy`).
- `get_profit_levers` lists all diversified levers with correct `requires` strings: `agritourism` — "non-crop cover above 20 heads"; `energy` — "capital and a field"; `digester` — "a qualifying herd"; `custom_work` — "a completed neighbour job" (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`; tool at `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`). Verified by probe.

## What is broken or missing now

- **DA-9 (still open, partial fix):** `get_observation`'s `opportunities` list is sliced to `MAX_OBSERVED_OPPORTUNITIES = 4` (`src/farmbench/engine/observe.ts:43, 1142-1149`). `visibleProfitOpportunities` now sorts by relevance (`src/farmbench/engine/profit-opportunities.ts:481-494`), and diversified levers score relevance 25 **only when `extendedSystems.diversified` is already defined** (`:391, 453-456`). At seed-1 day 1 and even after one agritourism event, the probe's observation window stays `["poultry","crop","livestock_processing","herd"]` — diversified levers tie at 25 with earlier-index levers and never enter the top four. An observation-only agent gets no diversified hint before it already knows to call a diversified tool.
- The `diversified` observation block (`src/farmbench/engine/observe.ts:526, 1199-1207`) is likewise emitted only when `state.extendedSystems.diversified !== undefined`, so it is absent on day 1 (probe: `diversified=undefined`).
- Orientation has no dedicated "non-crop status" read that lists all policies without a `policyId`; the agent must use `get_insurance_status` (which does) or know the id.

## Exact fixes

- In `opportunityRelevance` (`src/farmbench/engine/profit-opportunities.ts:384-477`), return a higher relevance (e.g. 34) for `agritourism`/`energy`/`digester` when diversified state is absent but the run has eligible fields/cash, so diversified levers occupy at least one observation slot before first use.
- Emit a `diversified: { events: 0, energySites: 0, digesters: 0, offeringsAvailable: true }` block unconditionally in `buildObservation` (`src/farmbench/engine/observe.ts:1199-1207`), gating only the detailed counts.
- Optionally add `get_non_crop_insurance_status` that decodes all `noncrop_policy:` applications and reports active/renewal state without requiring a `policyId`.
