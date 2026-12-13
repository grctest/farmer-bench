# Stage 5 - Pricing, rate curve and reputation

**Claim under test:** 1,400 x (1 + 1.5 x bookedShare^2) capped at 2.5x (3,500c/acre), whole-ten-cent rounding, offered rate at or above quote, standing applied to capacity only, and overpaying neither buys scarce capacity nor mints cash.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Curve | `src/farmbench/engine/commercial-helpers.ts:16-29` | source-verified | Pass |
| Ceiling 2.5x | `commercial-helpers.ts:13,25-28` | source-verified | Pass - 3,500c/acre |
| Rounding | `commercial-helpers.ts:27` | source-verified | Pass |
| Quote helper | `contractor-capacity.ts:192-197` | source-verified | Pass |
| Offer floor | `hire-contractor.ts:578-593,742-763` | source-verified | Pass |
| Higher offer discarded | `hire-contractor.ts:596-605,759-764` | source-verified | Pass |
| Standing factor | `contractor-capacity.ts:499-514` | source-verified | Pass |
| Standing from state | `hire-contractor.ts:135-144` | source-verified | Pass |
| Rate reads adjusted capacity | `contractor-capacity.ts:380-400`; `machinery.ts:474-499` | source-verified | `BA-05` (Low) |
| Physical cap in hints | `contractor-capacity.ts:238-264` | source-verified | `BA-02` |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote/booking.
- **Engine mutation.** Reputation only.
- **Scheduler/Night caller.** Locked amount at settlement.
- **Persisted state and invariants.** `amountCents`, `ratePerAcreCents`.
- **Observation and alerts.** Quote fields.
- **Ledger/NAV.** Locked cost is the ledger amount.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `BA-05` (Low), `BA-02` (Medium).
