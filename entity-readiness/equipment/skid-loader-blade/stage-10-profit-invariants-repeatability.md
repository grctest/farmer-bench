# Stage 10 — Profit, invariants and repeatability (`skid_loader_blade`)

**Stage verdict:** Partially functional / economic results **not verifiable** from a source-only audit. Generic machinery invariants and scoring persist across ticks and a second cycle is structurally possible; no fixed-seed dispatcher season was executed, and the source-derived buy/sell arithmetic shows a steep haircut. Evidence `source-verified` for mechanics, `not re-probed` for runtime.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Machine ids unique; money non-negative; work orders bound | `engine/state/invariants.ts#assertStateInvariants:1003,1074,1190-1200` | source-verified | Durable | Pass |
| Ledger balanced; NAV reconciles | `engine/ledger.ts#assertLedgerBalanced`; `engine/scoring.ts#reconcileNavBreakdown` | source-verified | Settled | Pass |
| Machine state survives tick/year boundary | `engine/facade.ts#endPhase`, `engine/tick.ts#runTick`, `engine/scoring.ts#computeDetailedNav:546-548` | source-verified | Durable | Pass |
| Second season path (hours/condition persist) | `applyMachineWear` accumulates `engineHours`; service resets only on due maintenance | source-verified | Repeatable | Pass structurally |
| Fixed-seed 365-day run reaches terminal state without harness faults | no dispatcher probe run | not re-probed | Repeatable | Not verifiable |

## Source-derived (not runtime) economics

| Path | New | Used | Lease 12 mo |
|---|---|---|---|
| Cash out at acquisition | 180,000¢ | 90,000¢ | 57,600¢ (month 1 now + 11 scheduled) |
| Resale basis at zero wear | 135,000¢ | 19,575¢ (58 cond / 2000 h / 2 yr / 25% haircut) | 0 (leased kit carries no equity) |
| Net after 3% commission + 15,000¢ transport | 115,950¢ | 3,988¢ | n/a |
| Construct value delivered | 10 condition pts per completed order (`CONSTRUCT_CONDITION_GAIN_PCT`), no entity-specific rate (SLBLADE-007) | same | same |

These figures are arithmetic from published constants (`engine/machinery.ts`, `engine/transaction-friction.ts#appraisalResaleCents`, `engine/machinery.ts#auctionSettlement`), **not** a realised P&L. Construction revenue is not entity-priced, so profitability for `skid_loader_blade` is **not verifiable**; generic reference-year profitability (seed 3 in `docs/reference/scripted-year-baseline.json`, a committed artifact) does not establish it. Runtime success is not claimed.

## Finding references

- SLBLADE-001 (High), SLBLADE-002 (High), SLBLADE-007 (Low); economic verdict not verifiable.
