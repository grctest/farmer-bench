# 5. Permanence and expiry

## Question

`ecosystemPermanenceClawback`, `expireEcosystemRecords`; do credits actually get
clawed back and expired, with live callers?

## Caller graph (source-verified)

| Helper | Live caller | Wired into the season loop? |
|---|---|---|
| `ecosystemPermanenceClawback` | `cancelEcosystemEnrollmentRecord` → `cancel_ecosystem_enrollment` tool (`src/farmbench/tools/registry/programs.ts`, order 24.5, phase M/A/E) | yes — agent-triggered |
| `ecosystemYearsHeld` | cancel tool + `ecosystemPendingClawbackCents` | yes |
| `ecosystemPendingClawbackCents` | `get_ecosystem_markets` and the observation ecosystem slice | yes, read-only projection |
| `expireEcosystemRecords` | `expireEcosystemRecordsForState` | yes |
| `expireEcosystemRecordsForState` | `src/farmbench/engine/compliance.ts#sweepComplianceFilings` → `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `finance-system.ts` Night tick | **live every Night** |

Neither helper is dead or uncalled.

## Permanence clawback (runtime-probed, seed 1)

`cancel_ecosystem_enrollment` on a freshly verified season record
(`probes/probe-ecosystem-loop.seed1.out` → `permanenceClawback`):

- `yearsHeld = 0 < permanenceYears = 1` → `reason: permanence_breach`;
- `clawbackCents = 50,400` (2× the 25,200 paid quote);
- ledger posts `fines` debit / `cash` credit (or `accounts_payable` when cash is
  short) and the record becomes `cancelled` with credits zeroed;
- buyer standing 50 → 45;
- the same-day cash fell 9,995,643 → 9,945,243.

This is real, not cosmetic.

## Expiry and auto-settlement (runtime-probed)

`expireEcosystemRecordsForState` expires `enrolled`/`pending` and `verified`
records whose contract term has ended, and auto-settles a verified unsettled
record at its `settlementQuoteCents` with the shared once key and a notice
(`ECOSYSTEM_CREDITS_SETTLED` / `ECOSYSTEM_RECORD_EXPIRED`).

Probe results:

- At **year 1 day 1** a day-1 season enrollment (ends year 1 day 1) was expired
  and auto-settled: `status: expired`, `note: credits settled`, cash +25,200,
  `ecosystemCreditsNavCents: 0` (`probes/probe-profit.seed1.out` →
  `seasonBoundary.atYear1Day1`).
- At year 1 day 1 a day-120 enrollment (ends year 1 day 120) did **not** expire
  (`probes/probe-ecosystem-loop.seed1.out` → `expiryAutoSettlement`:
  `cashDeltaCents 0`, `navAfter 25200`), which is correct for its term.

## What is broken or missing

- **The one-season term ends past the 365-day horizon (Medium, F4).**
  `addYears(yearIndex, day, contractYears)` sets
  `endsYearIndex = yearIndex + 1, endsDay = day` (same day next year). A crop
  year is 365 days, so an enrollment on day D ends at absolute day 365 + D.
  Therefore, inside a single 365-day season only a **day-1** enrollment reaches
  its term end at the first tick of year 1 (after the final day-365 Night). Any
  later enrollment's expiry is unreachable in-season; the agent must settle
  explicitly via `settle_ecosystem_credits` (which exists and works).
  `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` therefore does not by itself make
  "expire at season end" reachable.
- **The observation deadline for the contract end is placed at the term end**
  (`observe-alerts.ts#namedDeadlines` pushes `ecosystem_contract_end` at
  `endsYearIndex/endsDay`), so a day-120 enrollment shows a deadline in year 1
  that the 365-day runner never reaches.
- **No per-record exposure of the permanence liability in the core
  observation** (only `get_ecosystem_markets` shows
  `pendingClawbackCents`); the 2× liability on a freshly verified record is
  50,400 cents and the observation slice is pruned (F5).

## What works

- Clawback amount, ledger posting, status transition, buyer-standing dock and
  the pending-clawback projection are all live and consistent.
- The Night expiry consumer is a real caller and is idempotent: a second call
  on the same clock posts nothing and does not re-settle (shared once key and
  `ecosystemCreditsSettled` note/year/day marker).
- `get_ecosystem_markets` surfaces `pendingClawbackCents` and
  `totalPendingClawbackCents` before the agent acts.

## Evidence

- `probes/probe-ecosystem-loop.seed1.out` → `permanenceClawback`,
  `expiryAutoSettlement`.
- `probes/probe-profit.seed1.out` → `arm3EarlyExit`, `seasonBoundary`.
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`,
  `#ecosystemYearsHeld`, `#expireEcosystemRecords`,
  `#expireEcosystemRecordsForState`, `#ecosystemPendingClawbackCents`.
- `src/farmbench/engine/compliance.ts#sweepComplianceFilings`;
  `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`.

## Fix directions

1. For the short-term contract, end at the season boundary: set
   `endsYearIndex = yearIndex` and `endsDay = 365` (or the day before the
   anniversary) so a one-season enrolment expires inside the 365-day horizon
   regardless of enrolment day.
2. Publish a compact per-record `pendingClawbackCents`/`endsDay` line in the
   observation (see F5) so the agent can price early exit without calling
   `get_ecosystem_markets`.
