# The beekeeper and the pollination contract — FarmBench individual-entity audit

Static audit of the **beekeeper pollination contract** (`prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md`), re-derived from the current source tree on 2026-12-28.

## Verdict

**Partially functional** (source-verified only; no runtime probe executed).

- **Technical support: partially functional.** The `manage_bees` contract surface (`offers` / `accept_contract` / `cancel_contract` / `inspect_contracts`) is registered, schema-visible, state-mutating and consequential: acceptance binds live farm colonies and writes `apiarySeams`, `activePollinationContractColonyIds` and `rentedHivesForField` move those colonies' pollination credit to the contracted field, the farm-wide hive pool excludes them, Night settles bloom overlap, and observation/invariants expose the state. The **neighbour-apiary-as-provider** service the prompt describes is not implemented: there is no neighbour-owned colony capacity, and every contract reachable through the public tool binds a farm field.
- **Economic result: not viable as a paid neighbour service via the public tool.** `pollinationContractIsInternal` is true for every accepted contract (the accept handler requires the field to be in `state.fields`), so `direction` is always `internal`, no booking deposit posts, and Night settlement moves no cash. The quoted `feeCentsPerHive` is recorded but never charged, paid or posted through the ledger. No runtime probe was run; the yield-gain arithmetic is source-derived only.

## Scope and evidence classes

- Persona: a 365-day season agent that reads a pollination-sensitive crop, requests `manage_bees` `offers`, accepts one `POLL-…` contract for the target year, observes the seam placement and checks settlement. Fixed run parameters used for reasoning: `rulesetId = realism_v1`, detail `individual`, horizon `365` days, opening `buildStartingState` (default opening has `apiary: []`, four fields, the shipped neighbour catalog including Willow Creek Apiary).
- Evidence classes used: **source-verified** for every claim. No `runtime-probed` claims. `bun test` and the check chain were deliberately not run per the prompt.

## Stage results

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 01 | Identity, service ID and discovery | Partially functional | Neighbour record + `manage_bees` route verified; no bookable neighbour provider |
| 02 | Real effect vs record | Functional (for farm colonies) | Seams written, rented pollination credit wired |
| 03 | Best time to engage | Functional | GDD `startDay`/`endDay` and pre-bloom accept gate |
| 04 | Worst time and window consequences | Functional | `POLLINATION_WINDOW_ELAPSED`, `STALE_OFFER`, observationOnly |
| 05 | Booking, lead time and capacity | Functional | `POLL-<y>-<field>-<s>-<e>`, living-colony capacity, integer checks |
| 06 | Pricing and reputation | **Not functional** | Fee never posted/charged; calibrated formula present but live path is internal |
| 07 | Service quality and gates | Mostly functional | Per-acre density and yield effect live; potato listed but unmapped; rented credit lacks population share |
| 08 | Cancellation, penalties, failure modes | Functional | Cancel releases seams; specific rejection codes; deposit refund path |
| 09 | Fields, herds, machines, staff | Functional | Contract touches only apiary/field state, no work order; bloom-spray gate wired |
| 10 | Settlement, ledger and NAV | Partially functional | Contract settles and prunes; no ledger leg in the reachable flow; hives counted in NAV |
| 11 | Standing and reputation | Functional | Counterparty/neighbour standing on delivery; buyer standing derived |
| 12 | Profit and repeatability | Partially functional (unverifiable economically) | Fresh offers per `yearIndex`; fee-based profitability cannot be realized |
| 13 | Invariants, guards and 365-day durability | Source-verified, not runtime-probed | `assertApiaryContracts` covers accepted/settled; no 365-day run executed |

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [verification.md](verification.md) — anchor resolution, files and lat.md references
- [01-identity-service-discovery.md](01-identity-service-discovery.md)
- [02-real-effect-vs-record.md](02-real-effect-vs-record.md)
- [03-best-time-bloom-window.md](03-best-time-bloom-window.md)
- [04-worst-time-window-consequences.md](04-worst-time-window-consequences.md)
- [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md)
- [06-pricing-reputation.md](06-pricing-reputation.md)
- [07-service-quality-gates.md](07-service-quality-gates.md)
- [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md)
- [09-fields-herds-machines-staff.md](09-fields-herds-machines-staff.md)
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md)
- [11-standing-reputation.md](11-standing-reputation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [13-invariants-guard-paths-durability.md](13-invariants-guard-paths-durability.md)

## Method

1. Read the design docs required by the prompt (`lat.md/livestock.md`, `livestock-systems.md`, `spatial-realism.md`, `state-seams.md`, `crops.md`, `information-programs.md`, `providers.md`, `marketing-channels.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `lat.md/lat.md`, root `README.md`, `CHANGELOG.md`).
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → `manageApiaryContracts` → engine mutations (`bees.ts`) → `createApiarySystem` Night settlement → `observe-views.ts` → `ledger.ts`/`scoring.ts` → `invariants-livestock.ts`.
3. No source, test, catalog, config or `lat.md/` file was modified.
