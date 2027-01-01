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

---

## Implementation verification (2026-01-01)

All commands below were run from the repo root `/workspace/farmer-bench` after
the fixes landed. Only the narrow, relevant checks were run.

| # | Command | Result |
|---|---|---|
| 1 | `bun test tests/coop-call.test.ts` | 6 pass, 0 fail (cap deferral, default-on-due-date past the cap, recoverable debt, year wrap, notice codes, deferral count) |
| 2 | `bun test tests/unit/entity-readiness/workers-cooperative-representative.test.ts` | 32 pass, 0 fail (OB-CR-01..OB-CR-21 incl. new OB-CR-14..OB-CR-21: crop gate, slot gate, booking requirement, ticket replay, actingAs authority, outstanding call, year guard, haul premium gate) |
| 3 | `bun test tests/standing-pricing.test.ts` | 5 pass, 1 pre-existing unrelated fail ("lender reputation terms price interest with a neutral no-op"; interest accrual drift, out of scope) |
| 4 | `bun test tests/unit/sales-tails-coop.test.ts` | 5 pass, 0 fail |
| 5 | `bun test tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` | 8 pass, 0 fail |
| 6 | `bun test tests/unit/v6-coop-hedging-farmer.test.ts` | 8 pass, 0 fail |
| 7 | `bun test tests/sale-lineage.test.ts` | 8 pass, 0 fail |
| 8 | `bun test tests/unit/entity-readiness/organic-transitional-implementation.test.ts` | 7 pass, 2 pre-existing unrelated fails (negotiated-sale outlet returns `FEED_SAFETY_HOLD`; out of scope) |
| 9 | `bun test tests/haul-capacity.test.ts tests/unit/engine/buyer-standing-authority.test.ts` | all pass |
| 10 | `bun test tests/unit/tools/registry-inventory.test.ts` | all pass |
| 11 | `bun test tests/unit/w3-schema.test.ts tests/unit/runner/locks-deadlines-dryrun.test.ts` | 12 pass, 0 fail |
| 12 | `bun test tests/unit/engine/coop-call-default-debt.test.ts tests/unit/engine/enh-coop-capital-calls.test.ts` | 6 pass, 0 fail |
| 13 | `bunx biome check <17 touched files>` | no new lint/format error from these edits (remaining diagnostics are pre-existing `noShadow`/`organizeImports` in shared files) |
| 14 | `bunx tsc --noEmit` | exited 0 with no diagnostics |
| 15 | `bun run lat check` | 297 pre-existing diagnostics elsewhere; none in the two edited files (`lat.md/community-welfare.md`, `lat.md/finance.md`) |

### Deliberately not run

- the full test suite, directory-wide sweeps, 365/730-day simulations, builds,
  benchmarks, `bun run golden:update`, `bun run reference:year`,
  `bun run api:manifest`, live model providers.

### Regression coverage added by this pass

`tests/unit/entity-readiness/workers-cooperative-representative.test.ts`:

- `OB-CR-14` unlisted crop refused with the channel `cropIds`.
- `OB-CR-15` out-of-slot delivery refused with the published slot.
- `OB-CR-16` booking-free delivery refused as `SLOT_REQUIRED` naming `schedule_delivery`.
- `OB-CR-17` replayed settlement ticket refused as `DUPLICATE_TICKET` with no posting.
- `OB-CR-18` unauthorized `actingAs` operator refused as `NO_AUTHORITY`.
- `OB-CR-19` observation and `get_coop_status` publish the outstanding call and
  the observation points a scheduled call at `coop_capital_call`.
- `OB-CR-20` `schedule_coop_capital_call` year guard stops the engine re-issue.
- `OB-CR-21` the haul matrix withdraws the co-op premium (and publishes the gate
  reason) for an ineligible member.

Updated stale expectations in `tests/coop-call.test.ts` (the old "fourth attempt
does not default" contract) and in the co-op premium fixtures of
`tests/standing-pricing.test.ts`, `tests/unit/sales-tails-coop.test.ts`,
`tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` and
`tests/unit/entity-readiness/organic-transitional-implementation.test.ts`
(booking requirement + the single buyer-standing authority).

### Catalogue/reference note

COOP-M3 was closed by making the `coop_contract` channel's published
`daily_capacity_units` equal the receiving band (6000 bu/day) in
`src/farmbench/catalog/data/markets/markets.json`. No golden/reference artifact
was regenerated in this pass; if any committed catalogue-derived artifact or
golden hash covers the channel capacity label it must be regenerated upstream
(`bun run golden:update` / `bun run api:manifest` were deliberately not run).
