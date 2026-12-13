# Stage 5 - Pricing, rate curve and reputation

**Claim under test:** 900 x (1 + 1.5 x bookedShare^2), capped at 2.5x (2,250c/acre), whole-ten-cent rounding, offered rate at or above quote, and standing applied to capacity only.

## Verdict: Fully functional

The published curve, cap and rounding are exact. Standing scales capacity; because the rate is priced off that adjusted capacity it also lowers the rate (`SP-07`, Low). Published hints are not physically capped (`SP-04`, Medium).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Curve | `src/farmbench/engine/commercial-helpers.ts:16-29` | source-verified | Pass |
| Ceiling 2.5x | `src/farmbench/engine/commercial-helpers.ts:13,25-28` | source-verified | Pass - 2,250c/acre |
| Rounding | `src/farmbench/engine/commercial-helpers.ts:27` | source-verified | Pass |
| Quote helper | `src/farmbench/engine/contractor-capacity.ts:192-197` | source-verified | Pass |
| Offer floor | `hire-contractor.ts:578-593,742-763` | source-verified | Pass |
| Offer discarded when higher | `hire-contractor.ts:596-605,759-764` | source-verified | Pass |
| Standing factor | `contractor-capacity.ts:499-514` | source-verified | Pass |
| Standing from state | `hire-contractor.ts:135-144` | source-verified | Pass |
| Rate reads adjusted capacity | `contractor-capacity.ts:380-400`; `src/farmbench/tools/registry/machinery.ts:474-499` | source-verified | `SP-07` (Low) |
| Physical cap | `contractor-capacity.ts:385-395` vs `:238-264` | source-verified | `SP-04` |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote and booking.
- **Engine mutation.** Reputation via `adjustReputation` only.
- **Scheduler/Night caller.** Settlement uses the locked amount.
- **Persisted state and invariants.** `amountCents`, `ratePerAcreCents`.
- **Observation and alerts.** Quote fields published.
- **Ledger/NAV.** Locked cost is the ledger amount.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-07` (Low): capacity-only standing indirectly discounts the rate.
- `SP-04` (Medium): readout/bookability disagreement at trusted standing.
