# Stage 5 - Pricing, rate curve and reputation

**Claim under test:** 12,000 x (1 + 1.5 x bookedShare^2) capped at 2.5x (30,000c/acre), whole-ten-cent rounding, offered rate at or above quote, standing applied to capacity only, and price cannot buy scarce capacity or mint cash.

## Verdict: Partially functional

The curve and cap are exact. The published quote for tiling is not the curve at all: the market view returns the flat 95,000c/acre catalog install cost (`TD-04`). Standing also lowers the rate indirectly (`TD-09`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Curve | `src/farmbench/engine/commercial-helpers.ts:16-29` | source-verified | Pass |
| Ceiling 2.5x | `commercial-helpers.ts:13,25-28` | source-verified | Pass - 30,000c/acre |
| Rounding | `commercial-helpers.ts:27` | source-verified | Pass |
| Quote helper | `contractor-capacity.ts:192-197` | source-verified | Pass |
| Tiling charge | `hire-contractor.ts:146-161,531-537,572-596` | source-verified | Pass - capacity rate |
| Published tiling quote | `src/farmbench/tools/registry/machinery.ts:439-449` (`tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)`) | source-verified | Fail (`TD-04`) - flat 95,000 |
| Offer floor for tiling | `hire-contractor.ts:576-577` skips the caller offer entirely | source-verified | Pass - no overpay lever |
| Standing factor | `contractor-capacity.ts:499-514` | source-verified | Pass |
| Standing from state | `hire-contractor.ts:135-144` | source-verified | Pass |
| Rate reads adjusted capacity | `contractor-capacity.ts:380-400`; `machinery.ts:474-499` | source-verified | `TD-09` (Low) |
| Hints physically capped | `contractor-capacity.ts:238-264` | source-verified | `TD-06` |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** `tilingRatePerAcre` and `bookContractor`.
- **Engine mutation.** Reputation only.
- **Scheduler/Night caller.** Settlement uses the locked amount.
- **Persisted state and invariants.** `amountCents`, `ratePerAcreCents`.
- **Observation and alerts.** Quote fields.
- **Ledger/NAV.** Locked cost is the ledger amount.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-04` (Medium), `TD-09` (Low).
