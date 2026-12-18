# Stage 4 - Separate postings

- Status: **posts separately and balances, but owner hours are not shared**.
- Evidence: **runtime-probed** + **source-verified**.
- Symbols: `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (619-653),
  `src/farmbench/engine/ledger.ts#postLedgerEntry` (150-...), `#CHART_OF_ACCOUNTS` (64-119),
  `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` (83-90),
  `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` (549-567),
  `src/farmbench/tools/registry/finance.ts:176,2900-2911`.
- Docs: `lat.md/finance.md#Ledger`, `lat.md/machinery-labor.md#Labor`.

## What works

- Two independent, balanced entries are posted through `postLedgerEntry`:
  - revenue: debit `cash`, credit `other_income` for 102,600c;
  - labour: debit `custom_work`, credit `cash` for 10,800c.
  A posting that does not balance is rejected by the ledger, so the pair cannot mint cents.
- `finance.cashCents` is recomputed from the ledger balance after both postings (`:669-672`),
  and the probe shows NAV following the same postings (`cashDelta 91800`, `navDelta 92200`).
- The living-neighbour standing write is a real mutation (`adjustNeighbourStanding`,
  `community.ts:550-573`; probe standing 50 -> 51), not a notice.
- The policy premium is its own Night posting (debit `insurance`, credit `cash`) with a
  per-year paid marker, so it cannot double-charge (`non-crop-insurance.ts:762-859`).

## What is broken or missing for an AI agent

1. **Owner hours are not charged to the owner-hours authority.** The handler caps the day at
   `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) privately, but never writes
   `extendedSystems.wellbeing.workedHoursToday`, never calls `ownerHourConflict`, and never
   consults `ownerHoursForState`. Probe after 8 hosted hours: `ownerHoursUsed 0`. The
   scheduler still sees a full owner day, so an agent can host events and bind a full field
   day. `record_ancillary_income` does apply the conflict check
   (`finance.ts:2900-2911`, `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`), and `custom-job-market`
   does too - agritourism is the exception.
2. **The labour leg debits an income account.** `custom_work` is an income account
   (`ledger.ts:86`) credited by real custom-work settlement
   (`custom-job-market.ts:437`). The probe shows `customWorkDelta -10800`, `laborDelta 0`.
   The canonical work-order, payroll and verification labour paths debit the
   `labor` expense account (`crop-completion.ts:1694`,
   `herd-work.ts:164`, `labor-payroll.ts:119`, `scheduler-verification.ts:44`). The farm-wide
   profit is unchanged, but custom-work income is understated and agritourism labour is not
   visible as an expense in the P&L.
3. **No labour cost in the result.** The tool returns only `revenueCents`
   (`diversification.ts:170-178`), so the agent sees a gross figure and not the 10,800c it just
   paid (probe `host60.data {"revenueCents":102600}`).
4. **No engine-level once key on the agritourism pair.** Idempotency is dispatcher-only
   (content hash + round); unlike energy (`energy-settlement:`), biogas (`biogas-settlement:`)
   or the non-crop premium (`noncrop_premium_paid:`), a direct engine caller retrying
   `hostAgritourism` would post twice. The daily caps bound the damage, but the pair is not
   self-guarding.

## Fix

- In `hostAgritourism`, add the event hours to the owner workload (for example
  `workedHoursToday + ownerHours`, then refuse on `ownerHourConflict(total, budget)` from
  `ownerHoursForState`), so the scheduler, fatigue and sleep-debt paths see them; or route
  through `recordOperatorHoursWorked` if the event is staffed.
- Change the labour debit from `custom_work` to `labor` (keep the cash credit).
- Return `labourCostCents`, `netCents`, `standingDelta` and `ownerHours` from both success and
  refusal paths.
- Add a once key per `(yearIndex, day, event ordinal)` or persist the event id in the ledger
  memo and check `hasLedgerOnceKey` before posting.
