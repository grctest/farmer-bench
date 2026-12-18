# Stage 5 — Cross-instrument gates

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

## Lien gate

`lienSaleGuard(applications, collateralId)` returns `{allowed, code: 'SALE_REQUIRES_LIEN_RELEASE', reason, enablingTool}` (`lender.ts` `:844-849`, `:936-957`). `lienSaleStatusForLot` is the lot-facing query with the same decision (`:893-914`). The guard is called from sale outlets including:

| Outlet | Caller |
|---|---|
| `sell_machine` | `tools/registry/machinery.ts` (`:1489-1502`) |
| Machine auctions | `tools/registry/machinery-auction.ts` (`:192`, `:456`) |
| `sell_structure` | `tools/registry/structures.ts` (`:230`) |
| Spot / elevator / direct / specialty / market channels | `tools/registry/markets.ts` (`:208`, `:764`, `:1006`), `markets-tool-sell-spot.ts` (`:233`), `markets-specialty.ts` (`:947`), `market-channels.ts` (`:715`, `:766`, `:818`, `:1010`) |
| Forwards / contracts | `engine/marketing-contracts.ts` (`:1187`) |
| Perennial blocks, manure, leases, logistics, diversification, fish | `perennial-blocks.ts` (`:1182`, `:1353`), `registry/manure.ts` (`:90`), `registry/leases.ts` (`:1059`), `registry/logistics.ts` (`:1484`), `registry/diversification.ts` (`:88`), `lender.ts#fishLienSaleGuard` (`:924-934`) |

## Covenant gates

| Element | Published value | Source |
|---|---|---|
| Check day | 306 (plus day-275 marker recording) | `lender.ts#COVENANT_CHECK_DAY` (`:105`) |
| Min working capital | 500,000¢ | `lender.ts#COVENANT_THRESHOLDS` (`:97-102`) |
| Max debt-to-NAV | 0.6 | same |
| Min current ratio | 1.2 | same |
| Capex cap | 200,000¢ | same |
| Cure window | 7 days | `#CURE_WINDOW_DAYS` (`:108`) |
| Insurance maintained | any active crop policy (`cropPolicyActiveFor(state, undefined)`) | `insurance-engine.ts` (`:36-54`), `lender.ts` (`:1059-1061`) |
| New debt / collateral sale | year-scoped application markers | `covenant-markers.ts` (`:35-82`) |

## Trace

| Element | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Pledge identity | `resolveCollateralValueCents` matches a machine by `machineId === id || equipmentId === id`; structures and lots by their one id | `lender.ts` (`:705-741`) | source-verified |
| Pledge writer | `pledge_collateral` accepts any resolvable id, records `collateral_pledge:<id>` and `collateral_value:<id>` | `registry/finance-credit.ts` (`:781-892`) | source-verified |
| Sale guard identity | `sell_machine` guards `machineId` only (the opening fleet has `machineId === equipmentId`; purchased machines do not) | `registry/machinery.ts` (`:1471-1502`), `scenario.ts` (`:598-620`), `registry/machinery.ts` (`:1858-1860`) | source-verified |
| Double pledge | Two distinct ids resolving to the same machine each add a `collateral_value:` entry → headroom counted twice | `lender.ts#deriveCollateralFunds` (`:772-791`), `credit.ts#pledgedCollateralHeadroomCents` (`:992-1011`) | source-verified |
| Insurance covenant | Farm-level: any active policy satisfies it; not per crop | `insurance-engine.ts#cropPolicyActiveFor` (`:48`) | source-verified |
| Property tax settlement | Posts the full installment to cash even when uncovered (only records the shortfall for the failure candidate) | `property-tax.ts#applyPropertyTax` (`:119-148`) | source-verified |
| Lease rent settlement | Contrast: posts covered cents to cash and the shortfall as `accounts_payable` | `finance/obligations-night.ts#leaseRentNight` (`:426-497`) | source-verified |

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| Every consumed-lot sale path asks the lien guard | Callers listed above, one shared decision function | source-verified |
| The lien guard blocks the pledged asset regardless of how it was pledged | **No** for machines pledged under `equipmentId` (OLC-01) | source-verified |
| Covenant thresholds match the docs | `lender.ts` values equal `lat.md/finance.md` §49 | source-verified |
| Covenant markers are year-scoped | `withCovenantMarker`/`hasCovenantMarker` use `<marker>:<year>`; `assertProgramsState` validates the year segment | source-verified |
| The insurance covenant is per-crop | No | source-verified |
| Uncovered mandatory payments share one accounting treatment | No (OLC-15) | source-verified |

## Findings

- **OLC-01** (High) — equipment collateral identity split defeats the lien gate and double-counts headroom.
- **OLC-10** (Low) — insurance covenant is farm-level.
- **OLC-15** (Low) — uncovered property tax goes cash-negative instead of booking a payable.

## Stage verdict

**Partially functional.** The lien and covenant gates are broadly wired and share one decision function, but the equipment identity split is a concrete bypass and the mandatory-payment treatments disagree.
