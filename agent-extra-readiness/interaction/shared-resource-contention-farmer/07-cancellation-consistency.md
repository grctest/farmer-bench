# Stage 7 — Cancellation consistency

## Question

When a booking from each enterprise is cancelled, is the same penalty rate applied to both, and is it actually charged at settlement?

## Intended contract (docs)

`lat.md/machinery-labor.md#Contractor capacity` (45–47) names `cancellationPenaltyCents` as the late-cancellation charge. `lat.md/finance.md#Ledger` (7–11) requires a balanced posting for every money movement. `lat.md/error-model.md#Tool result codes` (13–19) expects stable codes for rejections such as `UNKNOWN_BOOKING` and `INSUFFICIENT_FUNDS`.

## What works

- **One published rate.** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT:71` is a single constant `0.25`; `#cancellationPenaltyCents:343-354` computes `round(rateCents × crewDays × 0.25)` and `#cancellationPenaltyFromCostCents:359-363` computes 25% of locked cost. There is no service, field, or enterprise parameter, so the *rate* is uniform by construction.
- **Both enterprises were charged that rate in the probe.** Probe 2 cancelled a `tiling` booking (`lockedCostCents: 12000`) and a `combine_harvest` booking (`3500`): penalties `3000` and `875`, `ratio: 0.25` for both, `cashDelta` exactly matching the penalty, and `expected` values from `cancellationPenaltyFromCostCents` matched. Both returned `OK` with `cancellationPct: 0.25`.
- **The charge is a real settlement, not a notice.** `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking:1346-1423` posts `contractor_expense` debit / `cash` credit (`:1377-1393`), removes the scheduled item (`:1403-1405`), and applies `adjustReputation(COUNTERPARTY.contractor, -3, ...)` (`:1395-1410`). Probe 2 observed contractor reputation falling from 50 to 55 after three honoured hires then to 52 after the two cancellations.
- **No caller-supplied cancellation percentage is accepted.** `hire_contractor` (`machinery.ts:983-998`) rejects a `cancellationPct` argument that differs from `CONTRACTOR_CANCELLATION_PCT`, so an agent cannot negotiate a lower rate.

## What is broken or missing for an AI agent

- **"Same penalty" is true only for the rate; the amount is enterprise-dependent.** The `tiling` base rate is 12000 cents vs `combine_harvest` 3500 (`BASE_RATE_CENTS:26-36`), so identical acreage produced locked costs 12000 vs 3500 and penalties 3000 vs 875. If the promise is read as "same penalty regardless of enterprise", it fails on amount even though the rate is uniform. This is a documentation/spec ambiguity, not a hidden per-enterprise rate table.
- **The locked cost — hence the penalty — is caller-inflatable.** `hire_contractor:1030-1046` accepts `rateCentsPerAcre`/`rate` as long as it is at least the engine quote. An enterprise that voluntarily pays 10× the quoted rate forfeits 10× the penalty, so two enterprises in the same week can forfeit different amounts under the same 25% rule.
- **The published alias has no live caller.** `contractor-capacity.ts#contractorCancellationPenaltyCents:357` is re-exported by `src/farmbench/public/engine.ts:391` and `public/engine-operations.ts:32` but has no production call site in `src/` or `scripts/`. Per the prompt's rule, a published helper with no live caller is a defect.
- **The unused-booking case never charges anything.** The tool description at `machinery.ts:811-812` claims "cancelling it (or leaving it unused) collects the documented 25% penalty". Probe 4 slept 25 days past a dueDay-15 booking and found zero `cancellationLedgerEntries` and zero `contractorLedgerEntries`; `contractor_booking` appears only in the read-only payable wall at `src/farmbench/engine/finance/obligations-night.ts:46-50`, with no night settlement charging it. So the penalty is consistent only when the agent explicitly calls `cancel_contractor_booking`; unused bookings are free.

## Fix

1. Make the published contract explicit: "uniform 25% of *state-derived locked cost*" and derive locked cost from the state quote rather than from a caller-supplied `rateCentsPerAcre` override; then both enterprises with equal crew days forfeit equal amounts.
2. Implement the unused-booking penalty: at `dueDay`/`endDay`, a night pass should post the 25% charge (or forfeit the locked cost) and remove the booking, using the same `cancellationPenaltyFromCostCents` helper so the rate cannot drift.
3. Wire `contractorCancellationPenaltyCents` into `cancel_contractor_booking`, or delete the alias and update `lat.md/machinery-labor.md#Contractor capacity` to name only `cancellationPenaltyCents`.

## Evidence citations

`src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT:71`, `#cancellationPenaltyCents:343-354`, `#cancellationPenaltyFromCostCents:359-363`, `#contractorCancellationPenaltyCents:357`, `#BASE_RATE_CENTS:26-36`; `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking:1346-1423`, `:983-998`, `:1030-1046`, `:811-812`; `src/farmbench/engine/finance/obligations-night.ts:46-50`; `src/farmbench/public/engine.ts:391`; `--seed 1` probe fields `cancellations`, `probe4.afterSleep.cancellationLedgerEntries`.
