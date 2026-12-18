# Stage 7 — Profit and repeatability

**Persona:** grass renter.
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; committed-artifact for the reference
year file; no runtime probe.

## Scope

Complete lease payment plus at least two rotation/rest cycles within 365 days;
verify rent, feed, condition, mortality and terminal NAV, and separate technical
support from economic viability.

## Tool surface and schema

Rent has no agent `pay_rent` action: it posts on Night through
`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (393–501),
composed in `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line
168). The agent's leverage is `lease_pasture` (leases.ts:1310),
`get_lease_status` (1894), `manage_pasture`/`assign_pasture`, `rotate_pasture`,
`graze_paddock`, and the read-side `get_nav_breakdown`
(observability.ts:1450) / `get_cash_flow_statement` (finance-tax group).
**Source-verified.**

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | All verbs above are single registered entries; Night rent has no tool entry by design | source-verified | Pass |
| Reachable | `leaseRentNight` is unconditional in the finance composer for every lease agreement | source-verified | Pass with PG-05 |
| Executed | On days 1 and 215 each active grazing lease posts `rent` debit / `cash` credit for the covered amount, once-keyed by `settlement:lease-rent:<leaseId>:<year>:<day>`; uncovered amounts post via `postUncoveredObligation` with a day-scoped key | source-verified | Pass with PG-05 |
| Effective | Cash, rent account and landlord standing move; a shortfall seeds `paymentFailureCandidate` and docks standing 4 points; `get_lease_status` and the payable wall read the same installments | source-verified | Pass with PG-05 |
| Observable / recoverable | `get_lease_status` shows `upcomingRent` and `settlements`; `get_nav_breakdown`/`get_cash_flow_statement` expose posting results; `pay_off_lien`-style recovery not needed for grazing leases | source-verified | Pass with PG-05 |
| Settled / durable | `postLedgerEntry` (`engine/ledger.ts#postLedgerEntry` 150) enforces balanced entries, closed-period watermark and once-key idempotency; `assertStateInvariants` (`state/invariants.ts#assertStateInvariants` 127) checks `assertLeaseRentObligations`, ids and cash/ledger parity at every phase boundary | source-verified | Pass |
| Repeatable / economical | Two rotation/rest cycles are attainable: `PADDOCK_REST_DAYS_REQUIRED = 21` and growth season days 1–245 (`grazing.ts#PASTURE_GROWTH_START_DAY`/`#PASTURE_GROWTH_END_DAY`), so a two-paddock rotation can re-enter a paddock roughly every 23 days, well within 365. Rent recurs on days 1 and 215 each year. PG-03 can end rotation early at 65 paddocks; PG-05 can halve year-1 rent | source-verified | Pass (with PG-03/PG-05 caveats); economic result **not verifiable** |

`scoreFarmRun` (`engine/scoring.ts#scoreFarmRun` 1291) always returns holding and
forced-liquidation NAV; `contractedLeaseRentCents` (1523–1544) includes active
grazing leases in obligations, and `leaseRentLiability` is carried as an audited
memo bucket (`par`, excluded from the total to avoid double counting — scoring.ts
lines 102, 148, 240, 948, 998). Herd condition/head loss reaches NAV through
`zone-observability.ts#livestockNavValueCents` as documented in
`lat.md/scoring.md#Single-authority valuation adjustments`. Terminal forced-basis
payouts post only through `season/attempt.ts#terminalSettlementPosting`.
**Source-verified.**

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Night rent posting and once-key idempotency | `finance/obligations-night.ts#leaseRentNight` 393–501; `#postUncoveredObligation` in the same file | source-verified |
| Rent composer order | `engine/finance-system.ts#createFinanceSystem` 168 | source-verified |
| Balanced ledger posting | `engine/ledger.ts#postLedgerEntry` 150–239 | source-verified |
| Invariant sweep | `engine/state/invariants.ts#assertStateInvariants` 127, `#assertLeaseRentObligations` 1453 | source-verified |
| Dual-basis NAV and lease liability | `engine/scoring.ts#scoreFarmRun` 1291, `#computeNav`, `#forcedLiquidationNav`, `#contractedLeaseRentCents` 1523, `NAV_BUCKET_BASES` 148 | source-verified |
| Terminal payout posting | `season/attempt.ts#terminalSettlementPosting` | source-verified |
| Two-cycle feasibility arithmetic | `engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` 68, `#PASTURE_GROWTH_START_DAY` 62, `#PASTURE_GROWTH_END_DAY` 64; `core/calendar.ts#DAYS_PER_CROP_YEAR` 6 | source-verified |
| Reference year is loss-making for three seeds | `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` | committed-artifact |

## Verdict and economics

- **Technical support:** the rent/rotation/NAV loop is wired end to end in source,
  with the caveats PG-03 (paddock cap), PG-05 (mid-year installment) and the
  cross-stage PG-01. No harness-crash or money-mint path was found in the
  grazing-lease seam itself.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed
  365-day dispatcher run was authorized or executed. The committed reference year
  reports all three scripted seeds unprofitable (`−23,045,970`,
  `−27,508,202`, `−16,597,981` cents; committed-artifact), but that is a generic
  crop-reference path and does **not** establish this persona's profitability or
  loss. Seed 1 profitability or generic reference profitability is explicitly not
  used as a proxy for the grass renter.

No additional finding unique to this stage beyond the carried/new findings
already recorded; PG-05 is detailed here and in stage 2.
