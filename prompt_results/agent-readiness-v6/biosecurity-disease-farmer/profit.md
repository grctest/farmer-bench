# Stage 7 — Profit, settlement and repeatability

Question: do prevention, movement, treatment, blocked sales, mortality,
depopulation and indemnity reconcile against cash, receivables and NAV across
a 365-day season and a repeat cycle?

## Stage verdict

**Partially functional (source-verified)** — the ledger and NAV plumbing is
single-source and reconciles, but the containment economy is thin under the
default hazard and one head-removal exit is un-gated (BD-1). No runtime probe
was run, so no profitability claim is made.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `get_finance`, `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_upcoming_obligations` | `finance.ts`; `observability.ts` |
| Reachable | yes — all `*` reads | registry |
| Executed | yes — every money movement goes through `postLedgerEntry` (balanced entries, monotonic `POST-` ids) | `ledger.ts:150` |
| Effective | yes — `computeNav` reads cash, livestock (state value), inventory, receivables, obligations and debt | `scoring.ts:1141,892-960` |
| Observable & recoverable | yes — `get_nav_breakdown`; high-severity `finance` alert when payables exceed cash; `get_upcoming_obligations` | `observe-alerts.ts`; `obligations-night.ts` |
| Settled & durable | yes — evidence paths block the sale before cash/inventory/head mutate; the write-off and indemnity settle in one handler call | `livestock-sale-gate.ts:528-812`; `followups.ts:606-627` |
| Repeatable | yes in source — second cycle paths exist (new purchase, second standstill, 30-day/Night clocks) | `buyLivestock`; `orderStandstill`; `advanceHerdDisease` |

## Reconciled economic effects (source-verified paths)

| Event | Postings | NAV effect | Source |
|---|---|---|---|
| Prevention vaccination | `husbandry_task`: 5,000 c + 1 h; `run_herd_diagnostic`: 2,500 c + veterinary account | cash down; no asset | `care.ts:84`; `herd-health-programme.ts:28` |
| Barn hygiene round | 1,200 c + bedding/clean (0 c) = 1,200 c | cash down | `predation.ts:131,797` |
| Predator control | 8,000–35,000 c (trap 10,000 c + permit) | cash down; no asset | `predation.ts:699` |
| Movement certificate | no ledger posting | none | `livestock-movements.ts:258` |
| Treatment + withdrawal | care spec cost; book value unchanged while blocked | cash down; sale blocked | `livestock-health.ts:154` |
| Evasion fine | 25,000 c: `fines` debit; cash up to balance, remainder to `accounts_payable` | NAV down by full fine | `livestock-sale-gate.ts:350-441` |
| Live/carcass sale | `livestock` credit / `cash` (or `receivables`) debit + gain/loss through `livestockSaleBookValueEntries` | cash up; livestock down | `livestock-value.ts`; `registry-livestock.ts` |
| Depopulation | `cash` debit / `gov_payments` credit for 50% of removed book value; `losses` debit / `livestock` credit for full removed value | net −50% of removed book value | `followups.ts:606-627` |
| Depopulation after evasion | no indemnity; full write-off | net −100% of removed book value, plus the 25,000 c fine | `followups.ts:572` |

## Source-derived arithmetic (not runtime-probed)

All figures are from the published constants and the current formulas; no seed
draw was executed.

- **Default annual hazard** for a confined 60-head layer herd at a 1,500-head
  cap: `density = 60/1500 = 0.04`, `annualRisk = 0.02 × 1 × (0.5 + 0.04) =
  0.0108` (≈1.1% per year; range-housed stock uses `housingRisk = 0.4`, ≈0.43%).
  The opening layer herd's book value is 48,000 c, so the expected annual book
  loss at the default hazard is ≈518 c — below the 2,500 c health-programme
  vaccination cost. Prevention only repays when density/introduction pressure
  raise the hazard (e.g. `introductionMultiplier = 2` and `density = 2` →
  ≈10% per year) or the herd's book value is much larger.
- **Indemnity is never a gain**: `DEPOPULATION_INDEMNITY_RATE = 0.5` pays 50%
  of removed book value while the write-off removes 100%; the herd is also
  gone, so a depopulated farm still loses half the herd's book value and the
  year's production.
- **A bought herd cannot be sold quickly**: 6 days of arrival standstill
  (`ARRIVAL_STANDSTILL_DAYS = 6`), then a free movement certificate, then the
  sale gate; a caller cannot shorten this path.
- **The evasion penalty is roughly half a sheep or a sixth of a cow**: 25,000 c
  is fixed (`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`) and is not reduced by
  cash position (the remainder accrues to `accounts_payable`).

## Cross-year persistence checks (source)

- Movement rows use `yearIndex * 365 + day` ordinals and the certificate id
  includes the year/day prefix, so a year-boundary rollover cannot reuse a
  certificate (`livestock-movements.ts:104`).
- `advanceDiseaseControlZonesNight` ages zones across the boundary and drops
  only at zero (`livestock-reportable.ts:210`).
- The earliest purchase row survives `HERD_MOVEMENT_CAP` eviction
  (`livestock-movements.ts:175-206`), keeping the 6-day arrival standstill
  provable after rollover.
- Ledger ids are monotonic across replay, so the indemnity and write-off cannot
  double-post (`ledger.ts:150`).

## Verdict on the persona's economics

Source-only: technically supported, but **not established as profitable**. The
officer pays small recurring prevention costs, can be forced into a 50%
haircut if the herd is depopulated, and cannot convert a blocked herd into
cash at full value. A fixed-seed 365-day run is required before any
profitability claim; none was executed in this pass.

