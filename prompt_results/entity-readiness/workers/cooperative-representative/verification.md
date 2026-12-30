# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree. **No runtime probe** (no fixed-seed dispatcher run, no `bun test`, no full check chain, no live model provider).

## Method

1. Read the required design docs first (`lat.md/community-welfare.md`, `marketing-channels.md`, `finance.md`, `enterprise-economics.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, root `README.md`, `CHANGELOG.md`).
2. Located each named symbol with `rg`, read the live handler and engine body, and followed handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Counted identifier occurrences to identify zero-caller helpers; checked the scheduled `applyCoopCallDefault` caller chain specifically.
4. Did **not** read `plans/` or `deferred/` for current status. Prior reports were used only as leads.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/community.ts#loadCommunityCatalog` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/community.ts#communityToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/community.ts#deliver_to_coop` | yes | yes | (module array) | 1 registration |
| `src/farmbench/engine/coop.ts#coopEquityValueCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/coop.ts#capitalCallCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` | yes | yes | yes | 6 |
| `src/farmbench/engine/coop.ts#COOP_NEIGHBOUR_ID` | yes | yes | yes | (imported by coop-system, negotiation, registry) |
| `src/farmbench/engine/coop-system.ts#coopMembershipActive` | yes | yes | yes | 4 (2 call sites) |
| `src/farmbench/engine/coop-system.ts#coopDefaultExposure` | yes | yes | yes | 6 |
| `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` | yes | yes | yes | 2 (definition + `settleOverdueCoopCalls` only) |
| `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | yes | yes | yes | 5 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | 17 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 127 |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | yes | 13 |
| `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` | yes | yes | yes | (imported by observe/logistics) |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |

## Source files cited

- `src/farmbench/catalog/community.ts`
- `src/farmbench/catalog/data/community/neighbours.json`
- `src/farmbench/catalog/data/markets/markets.json`
- `src/farmbench/catalog/data/grain-handling/receiving.json`
- `src/farmbench/catalog/data/competitors/competitors.json`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/coop.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/finance/transfers-night.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/buyer-standing.ts`
- `src/farmbench/engine/negotiation.ts`
- `src/farmbench/engine/elevator.ts`
- `src/farmbench/engine/direct-channels.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/types.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/runner/tool-validation.ts`

All 33 files are present in the current tree.

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/community-welfare.md#Cooperatives` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Not probed

- No fixed-seed public-dispatcher 365-day run was executed.
- No source-derived arithmetic claim in this report asserts a dispatcher path succeeds; arithmetic traces establish reachability/impossibility only.
- No claim is made about profitability from `farm-year-1y`, the scripted reference, or any single seed.
