# Stage 4 — Permanence and NAV

## Scope

`ecosystemPermanenceClawback` debits a later reversal and
`ecosystemCreditsNavCents` books value once.

## Verdict

**Fully functional at source level.** Early exit on a verified record posts a
real 2× clawback paid from cash with any remainder booked as accounts payable
and a standing hit; NAV counts verified unsettled credits at par (holding)
with a 50% forced-liquidation haircut, and settlement moves the value from NAV
to cash once.

## Evidence matrix

| Gate | Public tool / action | Exact schema keys | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Source | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Early exit / reversal | `cancel_ecosystem_enrollment` (`cancel_ecosystem_enrollment`) | `record_id`, `programId`, `reversal_pct` | registry 1; phase `M/A/E`; no predicate | `cancel` handler (`programs.ts:1701`) | `cancelEcosystemEnrollmentRecord` (`:904`) → `ecosystemPermanenceClawback` (`:1094`) with `yearsHeld = ecosystemYearsHeld` (`:1138`) | n/a | record status → `cancelled`, `creditsIssued` 0; invariant `assertEcosystemRecord` | `get_ecosystem_markets` `pendingClawbackCents`; observation `totalPendingClawbackCents` | `fines` debit / `cash` credit / `accounts_payable` credit; processor standing hit | `ecosystem-markets.ts:904`, `:1094`, `:1138`; `programs.ts:1737–1815` | source-verified |
| NAV booking | `get_ecosystem_markets`, scoring | none | readOnly `*` | `get_ecosystem_markets` (`advanced-systems.ts:323`) | `ecosystemCreditsNavCents` (`:882`) excludes settled and ledger-once records; `ecosystemNavCents` (`:1085`) returns 0 unless verified and unsettled | `scoring.ts:307` / `:927` | `settledYearIndex`/`settledDay` + note marker | `navCents`, `totalNavCents`; observation `ecosystem` slice | NAV bucket `ecosystemCredits` (holding 1, forced liquidation 0.5) | `scoring.ts:307–335`, `:1150–1230` | source-verified |
| Expiry / auto-settle | Night | none | Night pipeline | `expireEcosystemRecordsForState` (`:973`) | verified+expired records settle once and become `expired`; verified+settled expire without repaying | `settlementSweepsNight` (`lending-night.ts:153`) and `financialLifecyclesNight` (`lifecycle-night.ts:30` → `financial-lifecycle.ts:246`) | `status: 'expired'`, marker | `ECOSYSTEM_RECORD_EXPIRED` / `ECOSYSTEM_CREDITS_SETTLED` notices | once-key ledger posting | `ecosystem-markets.ts:973–1065`; `financial-lifecycle.ts:246–330` | source-verified |

## Full trace

1. **Permanence terms.** `ecosystemEnrollmentRecord` sets
   `permanenceYears = min(program.permanence_years, contractYears)`
   (`ecosystem-markets.ts:232`). Season contracts use `contractYears=1`, so a
   season claim is permanent for one year.
2. **Clawback.** `ecosystemPermanenceClawback` (`:1094`) returns
   `paid * 2` with reason `permanence_breach` when `yearsHeld < permanenceYears`,
   else applies the caller reversal percentage (`0..100`) or zero. The cancel
   handler (`programs.ts:1701`) climbs the record's verified credits via
   `ecosystemCreditPaymentCents`, posts `fines`/`cash`/`accounts_payable`, and
   applies a bounded `recordProcessorStanding` hit. A second cancel is refused
   as `ALREADY_SETTLED` because the record is now `cancelled`.
3. **NAV once.** `ecosystemCreditsNavCents` (`:882`) sums
   `ecosystemNavCents` only for verified records that are not settled and have
   no settlement once-key in the ledger. `scoring.ts` includes the bucket once
   and applies the published haircuts (`1` holding, `0.5` forced liquidation).
4. **Settlement flips NAV to cash.** `ecosystemSettlementMarker` sets
   `settledYearIndex`/`settledDay` and the note; the explicit tool and both
   Night callers write the same marker and once-key, so the value leaves NAV
   and enters `cash` exactly once.
5. **Expiry.** `ecosystemRecordExpired` compares `endsYearIndex`/`endsDay`.
   Expired verified records are auto-settled by the same helper/marker; expired
   enrolled records are closed with an `ECOSYSTEM_RECORD_EXPIRED` notice.

## Gaps

- F5 (Medium, stage 3) also affects permanence across seasons: overlap guard
  uses `startedYearIndex`, so a second record can be paid in year 1 while the
  earlier record's term is still active.
- F6 (Low) makes `reversal_pct` a no-op when supplied as the exported
  snake_case key: the cancel handler reads only `reversalPct`, so a caller using
  the published schema gets the default 0 and, for records still inside
  permanence, still receives the 2× breach clawback.

## Confidence

`source-verified` for clawback arithmetic, ledger legs, NAV inclusion and both
Night callers. The clawback path was not runtime-probed.
