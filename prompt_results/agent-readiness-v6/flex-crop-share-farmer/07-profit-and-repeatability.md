# Stage 7 — Profit and repeatability

**Stage verdict: Not verifiable (technically partial).** The settlement and NAV
machinery is live: rent, flex and crop-share landlord amounts are balanced
postings, NAV includes the contracted rent liability (with a defect for
late-created leases), and invariants survive the tick. But the persona cannot
complete its own cycle through the public surface — flex/crop-share leases are
uncreatable (FCS-C2) and renegotiation decisions are uncallable (FCS-C1) — so
there is no fixed-seed path that exercises the term-sheet edge. No dispatcher
probe or model run was authorized; profitability is not claimed.

## Public surface and exact schema

| Capability | Public tool / authority | Evidence class |
|---|---|---|
| Tenant NAV and dual basis | `get_nav_breakdown` (`observabilityToolEntries` 6.6); `scoring.ts#scoreFarmRun` (1291), `#computeNav` (1032), `#forcedLiquidationNav` | source-verified |
| Cash / balance sheet | `get_cash_flow_statement`, `get_balance_sheet` (`financeTaxToolEntries` 26/27); `financial-report.ts#buildCashFlowReport` | source-verified |
| Payable wall / shortfall | `get_upcoming_obligations` (26.5), `project_cash_flow` (26.6) | source-verified |
| Lease status / obligations | `get_lease_status` (29.6) | source-verified |
| Terminal outcome | `isBankrupt`, `bankruptcyReason`, `terminalSettlementPayout` (`scoring.ts`) | source-verified |

## Complete trace

- **Cycle completion (source-derived possibility):** a fixed lease created by
  day 1 pays on days 1 and 215 (`leaseRentNight`), can be noticed by day 185 and
  renewed/terminated at the day-185 Night pass (`renewLeasesOnNoticeDay`,
  `lending-night.ts:131`), and appears in NAV through `contractedLeaseRentCents`.
  A pasture lease follows the same rent path. A crop-share settlement requires a
  pre-existing `crop_share` lease and a delivered graded bushel lot; neither the
  lease structure nor (for flex) a public decision exists, so the persona's
  share cycle is not reachable by tool calls (FCS-C1/C2).
- **Engine mutation / settlement:** balanced `rent`/`cash` postings with
  `settlement:lease-rent:<id>:<year>:<day>` once keys
  (`obligations-night.ts:415–486`); landlord half of crop-share posted at
  `lease-engine.ts:1369–1391`; flex floored at agreed rent at 1242–1245.
  Uncovered amounts post once per lease/day/year via `postUncoveredObligation`
  (488–497, 342–389).
- **Scheduler / Night caller:** `finance-system.ts#createFinanceSystem` runs the
  finance composer only in the `night` phase (139–142); order is hash order
  (lease rent 168; sweeps 183 with crop-share and renewal; covenants 192).
  Day 365 changes only patronage/tax ordering (155–172) — no lease-specific
  exception.
- **Persisted state / invariants:** lease agreements, scheduled items, notice
  markers, ledger once keys and renegotiation records are plain persisted fields
  validated by `state/invariants.ts#assertStateInvariants` (127; lease checks
  1417–1434, 1453–1477). Ledger balance is asserted by `assertLedgerBalanced`
  (`finance.md#Ledger`). No cross-tick/year replay was performed.
- **Observation / alert:** `buildObservation` publishes `cashFlow`,
  `cashFlowAlerts`, `deadlines`, `alerts` (observe.ts:4072–4075, 4679–4688);
  `get_lease_status.settlements` quotes pending shares; `get_upcoming_obligations`
  shows the wall (with FCS-M1 mispricing).
- **Ledger / NAV settlement:** `scoring.ts#scoreFarmRun` (1291) always returns
  holding and forced-liquidation bases; `computeNav` (1032) reads the same
  ledger balances; `contractedLeaseRentCents` (1523–1547) feeds
  `outstandingObligationsCents` (1554–1585) and the `leaseRentLiability` audit
  line (948/998). `leaseRentLiability` is excluded from liability sums because
  the rent is already inside `obligations` — no double count.
- **Exact source symbols:** `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `#computeNav`, `#contractedLeaseRentCents`, `#outstandingObligationsCents`,
  `#bankruptcyReason`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`;
  `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`,
  `#upcomingObligationItems`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | NAV/cash/obligation reads are provider-visible and phase `*` | Pass |
| Reachable | Reads available in opening state | Pass |
| Executed | Night finance composer has live lease-rent, share and renewal callers | Pass |
| Effective | Rent/shares post to ledger and feed NAV | Pass (FCS-H1 NAV half) |
| Observable / recoverable | NAV breakdown, payable wall, status quotes, alerts | Pass (FCS-M1 mispricing) |
| Settled / durable | Balanced postings, once keys, invariant hub, dual NAV basis | Pass |
| Repeatable / economical | Second cycle is source-plausible for fixed/grazing; persona flex/crop-share cycle blocked; no seed run | **Fail technically for persona (FCS-C1/C2); Not verifiable economically** |

## Persona-specific notes

- **Technical support vs economic viability:** the engine supports real
  lease-cash flows and dual-basis NAV, so the mechanic is not cosmetic; but
  support is not viability. The committed reference baseline
  (`docs/reference/scripted-year-baseline.json`, **committed-artifact**) records
  all three reference seeds as unprofitable, and no fixed-seed persona run was
  performed, so no profitability claim — positive or negative — is made for
  this lease-terms strategy.
- The most important NAV defect is FCS-H1: for a lease created after day 215,
  `contractedLeaseRentCents` treats both installments as paid (`day < clock.day`)
  while no cash was posted, overstating terminal NAV by the annual rent even as
  the payable wall shows an overdue item. This is a source-derived state-
  integrity failure, not a runtime observation.
- Guard paths that *do* fail safely (source-verified): below-reserve bids
  (`AUCTION_BELOW_RESERVE`), duplicate lease ids/parcels/fields, out-of-band
  rates, grazing both-bases, out-of-window auctions, unknown/terminated leases,
  non-share structures at `settle_crop_share`, and blocked share settlements
  that release their reservation with a specific code.
