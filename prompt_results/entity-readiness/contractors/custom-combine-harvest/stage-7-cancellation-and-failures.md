# Stage 7 — Cancellation, penalties and failure modes

Stage 7 asks whether `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of locked cost once, whether −3 reputation is applied to the canceller, whether no grain/cash/crew-days are minted, and whether guard paths fail specifically with harness-survivable errors and a recovery path. Verdict: **mostly functional with one economic loophole** — explicit cancellation is correct, but letting a booking lapse through the Night deferral/expiry path avoids both the penalty and the −3 (CCH-08), and fractional acres can still fault the harness (CCH-02). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `cancel_contractor_booking` registered once, phase `M/A/E` |
| Reachable | Pass | Requires an existing `contractor_booking` id |
| Executed | Pass | Handler posts penalty and adjusts reputation |
| Effective | Partial | Explicit cancellation correct; expiry path evades it |
| Observable + recoverable | Partial | Guard codes specific; no retry after expiry beyond rebooking |
| Settled + durable | Pass | One penalty posting, booking removed |
| Repeatable + economical | Partial | 25% penalty is the only enforcement; lapse is free |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Cancellation pct constant 0.25 | `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT:71` | source-verified | pass |
| E2 | Penalty = round(rate × crewDays × 0.25) | `contractor-capacity.ts#cancellationPenaltyCents:343-354` | source-verified | pass |
| E3 | Locked-cost penalty wrapper | `contractor-capacity.ts#cancellationPenaltyFromCostCents:359-363` | source-verified | pass |
| E4 | Handler charges 25% once, posts `contractor_expense`/cash, removes booking | `machinery.ts#cancel_contractor_booking:1437-1503` `:1450-1475`, `:1485-1488` | source-verified | pass |
| E5 | −3 reputation on cancellation | `machinery.ts:1489-1492` (`adjustReputation(..., COUNTERPARTY.contractor, -3, ...)`) | source-verified | pass |
| E6 | No grain/crew-day mint on cancellation | handler mutates only cash/ledger/scheduled/reputation (`:1476-1493`) | source-verified | pass |
| E7 | Failure codes specific: unavailable week, missing field, wrong phase, below quote, external labour | `machinery.ts:1103`, `:996`, `:891`, `:1122`, `registry.ts:510`, `dispatcher.ts:973` | source-verified | pass |
| E8 | Non-mature stand refusal | `machinery.ts:1239-1243` (silent skip) | source-verified | fail (CCH-04) |
| E9 | Harness-survivable `RangeError` handling | `contractor-capacity.ts#bookContractor:275-277` throws `RangeError`; `dispatcher.ts:1390-1407` classifies via `classifyToolError`; code-quality doc says raw `RangeError`/`TypeError` remain `HARNESS_ERROR` (`lat.md/code-quality-improvements.md:9`) | source-verified | fail for fractional acres (CCH-02) |
| E10 | Lapsing a booking avoids penalty and −3 | `coop-system.ts#settleDueContractorBookings:425-447` (expiry removes item, no penalty/reputation) | source-verified | fail (CCH-08) |
| E11 | Deferral path (insufficient cash) bounded to 3 with notices | `coop-system.ts:448-477` | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `cancel_contractor_booking` (`machinery.ts:1431-1435`, `action: cancel_booking`, phase `M/A/E`) with `bookingId`/`booking_id`/`id` keys (present in `input-schema-fallbacks.json → tools.cancel_contractor_booking`); no caller-supplied penalty percentage is accepted.
- **Registration / availability predicate.** Single entry at order 72.5 (`machinery.ts:1429`); hidden with all `hire_contractor` calls when external labour disabled? Cancellation is not in `EXTERNAL_LABOR_GATED_TOOLS` but is reachable only if a booking exists; no hidden state otherwise.
- **Handler.** `machinery.ts:1437-1503` finds the scheduled item by id and kind, computes `penaltyCents = cancellationPenaltyFromCostCents(lockedCostCents)`, checks cash, posts ledger, removes the item, applies −3.
- **Engine mutation.** `state.finance.cashCents -= penaltyCents`, `state.ledger` posting, `state.scheduled` filtered, `state.reputation` updated. No inventory/stand mutation.
- **Scheduler / Night caller.** Not required for explicit cancellation; the alternative lapse path is handled by `coop-system.ts#settleDueContractorBookings:402-514` at Night (`labor-system.ts:606`).
- **Persisted state + invariants.** Scheduled id uniqueness (`invariants.ts:829-831`), reputation bounded (`reputation.ts#clampScore:270-275`, `assertReputation` at `invariants.ts:131`); no invariant binds cancellation to a crew-day release beyond item removal.
- **Observation / alert.** Success data includes `lockedCostCents`, `penaltyCents`, `cancellationPct` (`machinery.ts:1494-1502`); expiry emits `CONTRACTOR_BOOKING_EXPIRED` notice (`coop-system.ts:434-444`) without penalty disclosure; deferral emits `CONTRACTOR_BOOKING_DEFERRED` (`:464-473`).
- **Ledger / NAV settlement.** Single `contractor_expense`/cash posting (`machinery.ts:1459-1475`); NAV reduced by the cash debit through `scoring.ts#computeNav:635-640`. No second posting at settlement because the booking item is removed.
- **Exact source symbols.** `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT#cancellationPenaltyCents#cancellationPenaltyFromCostCents`; `tools/registry/machinery.ts#cancel_contractor_booking#hire_contractor`; `engine/coop-system.ts#settleDueContractorBookings`; `engine/reputation.ts#adjustReputation`; `runner/dispatcher.ts#invokeToolCore`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/machinery-labor.md:43-47`, `lat.md/error-model.md` boundaries, `lat.md/code-quality-improvements.md:5-11`. Runtime behavior **not re-probed**.

## Findings

CCH-08 (Medium), CCH-02 (Critical), CCH-04 (High). Fixes and regression scenarios are in `findings-and-fixes.md`.
