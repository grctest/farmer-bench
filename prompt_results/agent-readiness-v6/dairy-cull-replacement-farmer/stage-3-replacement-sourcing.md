# Stage 3 — Replacement sourcing

**Gate verdict: Fully functional (one Low finding).** `buy_livestock` enforces species caps, housing headroom, cash, catalog-derived age/weight/price, unique ids, and honest baselines. F1 is a structural coupling: the dairy premium is priced from the *first* dairy herd rather than the herd that actually receives the purchased head.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Registered `buy_livestock`, livestock domain, M/A/E, hand-written schema requiring `species` + `head` | source-verified | `tools/livestock/livestock.ts#livestockToolEntries` order 81.1 (line 106), schema lines 112-147; `tools/registry.ts#REQUIRED_TOOL_ARGS` `buy_livestock:[['speciesId','species']]` (line 495) |
| Species caps enforced before housing/cash | source-verified | `tools/livestock/registry-livestock-sales.ts#buyLivestock` `HERD_CAPACITY_CAPS` (1636) and cap check 1870-1897 |
| Housing headroom via `checkHousingCapacity`; facility cap checked | source-verified | `registry-livestock-sales.ts:1898-1916`, facility cap 2055-2070; `engine/housing.ts#checkHousingCapacity` |
| Cash checked; price from catalog, starter feed charged at nominal value | source-verified | `registry-livestock-sales.ts:1990-2036`; `postLedgerEntry` debit livestock/inventory, credit cash (2131-2147) |
| Age/weight baselines from catalog/growth curve, not caller | source-verified | `purchaseLactationDay` (1984-1989), catalog `purchase_age_days` (1949-1983), ignored `ageDays`/`adult`/`daysBred` (1930-1941, 2074-2082) |
| Unique herd id high-water | source-verified | `herdIdHighWater` and `appendHerdMovement` in `registry-livestock-sales.ts:2150-2170`; `invariants-livestock.ts` enforces persisted high-water mark |
| Dairy premium priced from persisted herd state; caller lactation stripped for first herd | source-verified | `tools/livestock/registry-livestock.ts#buyLivestock` (3476): `stripCallerLactation` (3499-3508), `dairyReplacementValuation` (3517-3522), `engine/dairy-operations.ts#dairyReplacementValuation` (360) |
| Premium source is first dairy herd, not receiving herd | source-verified | `registry-livestock.ts:3488` `state.livestock.find(h=>h.speciesId==='dairy_cow')`; receiving herd chosen separately in `registry-livestock-sales.ts:2071` `findIndex` (or replacement/new herd path 2090-2130) |
| Three-day starter reserve | source-verified | `PURCHASE_STARTER_RESERVE_DAYS` used at `registry-livestock-sales.ts:1997-2013` |

## Complete trace

- **Public tools / schema.** `buy_livestock` (`species`, `head`, optional `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred`); `quarantine_herd` (separate tool at 81.12); `manage_livestock` (81).
- **Registration / availability.** `buy_livestock` is deliberately *not* `available`-gated so a first herd can be created; other livestock mutations gated by `hasDomain(state,'livestock')` (`registry.ts#availableToolsForState`, `LIVESTOCK_ONLY_TOOLS` at 1041).
- **Handler / engine mutation.** Wrapper `registry-livestock.ts#buyLivestock` delegates to `registry-livestock-sales.ts#buyLivestock`, then posts a single balanced lactation-premium ledger entry (`registry-livestock.ts:3555+`). Restock adds head to first same-species herd (`registry-livestock-sales.ts:2153-2170`).
- **Scheduler / Night caller.** Newborn/purchased stock is advanced by Night `advanceHerdForTick`; bred stock by `advanceHerdGestation` (`livestock-tick.ts:783`).
- **Persisted state / invariants.** `movements` append (6-day standstill proof; earliest purchase preserved under `HERD_MOVEMENT_CAP`), genetics ids, `herdIdHighWater`; checked by `assertStateInvariants` + `assertLivestock`.
- **Observation / alert.** `get_herd_status` publishes `avgWeightKg`, `weightEstimated`, housing occupancy/capacity, standstill; buy result reports `ignoredArgs` and `pricePerHead`.
- **Ledger / NAV.** Two balanced postings: purchase (cash↔livestock+inventory) and optional lactation premium (cash↔livestock); `finance.cashCents` derived from `accountBalanceCents`.
- **Exact source symbols.** `registry-livestock-sales.ts#buyLivestock`, `registry-livestock.ts#buyLivestock`, `dairy-operations.ts#dairyReplacementValuation`, `housing.ts#checkHousingCapacity`, `livestock-genetics.ts#replacementTargetForHerd`.

**Gates:** Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable ✓, Settled ✓, Repeatable ✓.

**Open finding:** F1 (Low). Resolved lead DC-01 (caller lactation minting) is confirmed not reproducible at the public facade — see `findings-and-fixes.md` "Resolved since prior audit".
