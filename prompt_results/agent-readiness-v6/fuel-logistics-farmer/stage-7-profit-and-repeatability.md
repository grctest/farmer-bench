# Stage 7 — Profit and repeatability (fuel-logistics farmer)

## Stage verdict

**Not verifiable.** Multiple refill/delivery/burn cycles and a reserve-constrained dry-tank recovery are mechanically repeatable, but no fixed-seed comparison establishes that fuel logistics pay for themselves.

## Scope

Multiple refill/delivery/burn cycles and dry-tank recovery within 365 days; verify fuel expense, inventory, prepaid expenses, machinery value and stalled-work costs; separate technical support from economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Fuel tools M/A/E; Night delivery and scheduler passes repeat daily | source-verified |
| Provider schema / aliases | As stages 1–6 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `inputs.ts#inputsToolEntries` | source-verified |
| Engine mutation | Tank/lot/scheduled state persists; delayed orders pause and resume | source-verified |
| Scheduler / Night caller | `deliverDueFuel`, `createMachinerySystem`, `postWorkOrderCosts` | source-verified |
| Persisted state / invariants | `assertStateInvariants` across ticks/year boundary | source-verified |
| Observation | No fuel economics view | source-verified |
| Ledger / NAV / scoring | Fuel expense/prepaid/inventory postings; machinery value in `src/farmbench/engine/scoring.ts#scoreFarmRun`; published baseline seed 1 unprofitable | source-verified / committed-artifact (baseline only) |

## Positive path

An agent can buy on tier breaks, keep the yard stocked, refill machines, absorb a shock and resume paused work; each cycle posts once and inventory/prepaid balances reconcile in scoring.

## Negative / guard path

Fuel purchases are cash↔inventory neutral until burned, so a careful fuel season cannot be shown profitable from source alone; the published reference driver is a different strategy.

## Citations

`src/farmbench/engine/machinery-system.ts#deliverDueFuel`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Code claims source-verified; the published baseline is a committed-artifact and not evidence for this persona. No runtime probe was run.

## Stage findings

- F-82-6 — Medium — no fixed-seed tier/delivery-versus-stockout NAV comparison; add one with a profitable-seed check after the pricing parity fix.
