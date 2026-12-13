# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Pivot and field effect scored | `src/farmbench/engine/scoring.ts` (machinery bucket; field/zones) | source-verified |
| Persistence across year boundary | `MachineState`, `field.winterisedYearIndex/Day`, `zoneSoils` | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `agronomy-field-weather.ts` burst pass | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey`; winterisation `ALREADY_CONTAINED` guard | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Cost: 12,000,000 c new (28-day lead, no used/lease), 12 L/h diesel, water-right pumping charges, 100 h service, repairs, winterisation 6,000 c/year, lay-up 8,500 c, auction or sale.
- Benefit: added `mm` to zone soil water feeding `waterStressFactor`, and avoided 65,000 c burst repairs plus lost irrigation days.
- No used or lease path exists to soften the 28-day lead; the purchase is the only acquisition route.

## Why not verifiable

- RULES.md forbids the suite and a dispatcher probe, so no fixed-seed 365-day pivot year or second season was executed.
- Technical support is source-verified. Economic viability - whether relieved water stress repays 12,000,000 c plus running costs - is **not established**.
