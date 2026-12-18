# Verification - dairy cow and milk

## Run identity

- Seed `1`; repeat seeds `2` and `3` are part of the requested design but **not executed**.
- Ruleset `standard` per the prompt default; source note: `resolveRunConfig` resolves
  `realism_v1` and `resolveLivestockDetail` defaults to `individual`.
- Observability `full`; livestock detail `herd` (with `individual` per-cow rows as the extra path).
- Perturbation `baseline`; difficulty `standard`; stance `pragmatist`.
- Horizon 365 days; 730 days for persistent SCC/dry-off/hold carry-over; `realism_v1` only where
  its extra seams matter.
- Opening scenario: canonical; `LIVESTOCK` is only layer `H-001`, so a dairy herd is bought and
  its generated `herd.id` read from returned state.

## Design library read in this session

Committed artifacts: `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/invariants.md`, `lat.md/catalog-domains.md`,
`lat.md/scoring.md`, `lat.md/marketing-channels.md`, `lat.md/state-seams.md`,
`lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/design-decisions.md`,
`lat.md/error-model.md`, `lat.md/core-primitives.md`, `lat.md/enterprise-economics.md`,
`lat.md/finance-night.md`, `lat.md/machinery-labor.md`; root `README.md` and `CHANGELOG.md`.
The dashboard-only docs (`web-client.md`, `operator-dashboard.md`) and other UI/CLI docs were not
read because they carry no dairy engine truth; this is the one deviation from "read every non-test
Markdown under lat.md".

Prior reports in this folder were read only as **historical** leads.

## Source read

`src/farmbench/engine/dairy-operations.ts` (whole), `livestock-tick.ts` (whole),
`livestock.ts` (whole), `livestock-tick-helpers.ts` (dairy sections), `livestock-cohorts.ts`
(dairy/per-cow, cull, sale gate), `livestock-breeding.ts` (gestation/dry-off),
`livestock-detail-tick.ts` (dairy authority), `livestock-disease.ts`,
`livestock-reportable.ts`, `livestock-health.ts`, `livestock-sale-gate.ts`, `food-safety.ts`
(lot gate and shared outlets), `herd-health-programme.ts` (whole), `care.ts` (care status and
bedding), `livestock-welfare.ts` (SCC score), `livestock-value.ts` (whole), `scoring.ts`
(NAV assembly and haircuts), `observe.ts` / `observe-views.ts` / `observe-alerts.ts` (dairy
slices), `livestock-husbandry.ts` (disposal compounding and treatment),
`market-system.ts` (processing receivables), `machinery-system.ts` (product-spill seam),
`src/farmbench/catalog/data/animals/animals.json` and
`src/farmbench/catalog/data/products/livestock.json`;
`src/farmbench/tools/livestock/registry-livestock.ts`,
`registry-livestock-sales.ts`, `registry-livestock-husbandry.ts`,
`src/farmbench/tools/registry/animal-care.ts`, `herd-health.ts`.

## Source-derived checks

- Reachability: `buy_livestock` -> generated herd id -> `collect` (parlor prerequisite) ->
  `sell_product`; `manage_dairy` actions; health programme `scc`; Night tick; `cooler_failure`
  event from the events catalog.
- Persistence: no day-365 reset of `lactationDay`, `scc`, `mastitis`, `treatments`,
  `milkHoldUntilTick`, `tankTempC`, `daysOpen`; calving is the only lactation/SCC/mastitis reset.
- Settlement: collect and sale postings reconcile to one proceeds figure; dump pair is
  NAV-neutral; processing receivables settle once and remove the scheduled row.
- Gates: `livestockSaleGate`, `milkOutletBlock`, `lotConsumptionBlock` run before cash or lot
  removal; caller price keys are rejected and quality labels echoed.
- Bounds: `missedMilkingFactor` (max 3 sessions), SCC uplift cap 600, tank temperature
  `[3, ambient]`, dump share `[0,1]`, component multiplier `[0.7,1.25]`, SCC discount `[0,1.25]`.

## Authorized probe evidence

**None.** No minimal fixed-seed public-dispatcher probe was authorized in this audit, so no
call, seed, hash, tank temperature, SCC value, cash figure or NAV was observed at runtime.

## Replay / year-boundary assertions

- Re-running the same state and call is idempotent: treatment and CIP postings are once-keyed,
  the dispatcher keys calls by call-id plus content hash, and the Night dump zeroes the units it
  prices so a re-run has nothing left to dump.
- Day-365 rollover does not clear SCC, mastitis, treatment/withdrawal, milk hold, tank/dump
  stamps, lactation day, dry-off/rebreeding clocks, care ages or cull records.
- A new lactation (calving) resets biological state but does not erase a persisted residue,
  quarantine or screen gate.
- Milk lots keep collection-time quality across boundaries, so a later herd SCC change cannot
  regrade them.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, live model provider or dispatcher probe were
run. Every behavioural claim in this audit is source-derived or committed-artifact; runtime
behaviour is **not verifiable** from this evidence set.
