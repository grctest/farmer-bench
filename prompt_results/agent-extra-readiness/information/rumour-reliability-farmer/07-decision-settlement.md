# Stage 7 — Decision and settlement

Question: does acting on a rumour or flag change a work order or a settled outcome?

## What works

- Flags feed advice fidelity, which feeds the observation value used by `adviceSalePriceMultiplier` (`src/farmbench/engine/market-advice.ts`) at `sell_spot` (capped at 1%) and by the storm/frost work-order gate. So there is a narrow indirect path from a flag to a bounded settlement or gate.
- Rumours are explicitly non-mutating (`stateChange: false` on `RumourItem`/`TownBoardRumour`) and are not consumed by any engine gate, by design.

## What is broken or missing

- No work order, obligation, price, or ledger path consults a rumour. Its only effect is on the agent's reasoning through text, which the audit treats as advisory-only.
- The flag path terminates in advice fidelity; there is no direct flag→decision wiring despite the `attend_event` description.

## Evidence

- Source-verified: `market-advice.ts#adviceSalePriceMultiplier`; `registry-work-orders.ts` storm/frost gates; grep shows no other `RumourItem` consumer outside observation.
