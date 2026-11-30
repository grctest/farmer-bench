# Stage 7: Cancellation, penalties and failure modes

Verify 25% forfeiture, −3 standing and specific non-destructive guard failures.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`CONTRACTOR_CANCELLATION_PCT=0.25` (`contractor-capacity.ts:102`); `cancellationPenaltyFromCostCents:456-460`; `machinery.ts#cancel_contractor_booking:1924-1975` refuses unknown bookings, charges once, and returns specific codes. `coop-system.ts#settleBookingForfeiture:501-559` posts the 25% debit/cash credit, removes the booking, applies −3 standing with a deterministic notice id, and never posts negative cash. Night expiry/window-miss/willow paths use the same seam (`:908-1057`).

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `CONTRACTOR_CANCELLATION_PCT:102` | 25% published | source-verified |
| Reachable | `cancel_contractor_booking` at `machinery.ts:1924-1975` | Cancel tool in M/A/E | source-verified |
| Executed | `settleBookingForfeiture:501-559` | Forfeiture applied once | source-verified |
| Effective | −3 reputation at `:528-557` | −3 standing applied | source-verified |
| Observable and recoverable | `CONTRACTOR_BOOKING_FORFEITED` notice | Notice with penalty and reason | source-verified |
| Settled and durable | booking removed, cash clamped | Booking removed, cash non-negative | source-verified |
| Repeatable and economical | `hire_contractor` rebook path | Rebooking path available | source-verified |

## Stage verdict

**Fully functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
