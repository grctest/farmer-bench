# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable (economic); structurally source-supported (technical). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon, second season considered for persistence.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| One 365-day year = 1460 phase ticks; clock persists across boundary | `engine/clock.ts`, `engine/tick.ts#runTick`, `engine/facade.ts#endPhase` | `source-verified` | Repeatable | Structurally pass; not run |
| Cost stream exists: purchase/lease, diesel, attach/travel distance→fuel, service, parts, lay-up, resale | stages 2, 6–9, 11; `engine/scheduler/index.ts#postWorkOrderCosts:1212-1235`, `engine/machinery-system.ts#runScheduledMaintenance:1139-1234`, `MACHINE_LAY_UP_COST_CENTS:968` | `source-verified` | Settled | Structurally pass |
| Co-op settlement stream exists for sugar/tare actually earned (with clamp decay) | `engine/crop-completion.ts:905-912,950-955`; `engine/crop-quality.ts#sugarBeetQuality:140-175`, `#advanceStoredCropQuality:465-511` | `source-verified` | Effective | Partial — `BDL-002`, `BDL-003` distort the stream |
| Condition / hours / service / clamp / quality memory persist into a second season | `MachineState` and `InventoryLotState.storageQuality` seams; `withRecomputedResale`; `engine/crop-quality.ts#advanceStoredCropQuality` | `source-verified` | Settled | Structurally pass; not run |
| Invariants hold in steady state | `engine/state/invariants.ts:699,795,842,896-904,967` | `source-verified` | Settled | Structurally pass; not run |
| Fixed-seed 365-day run reaches terminal state without harness faults | no dispatcher probe authorized; no `bun test` run | `runtime-probed` | Repeatable | **Not verifiable** |
| Set-level profitability | no set-only margin artifact; `docs/reference/scripted-year-baseline.json` is whole-farm and would be `committed-artifact` even if cited | `committed-artifact` (not used as proof) | Economic | **Not verifiable** |

## Full end-to-end trace

- **Public tool / exact schema:** a full season would use the union of stage 2–12 schemas; no single `run_season` tool is in scope for this audit (the `farmbench run` driver is a separate CLI path, not a dispatched agent tool).
- **Registration / availability predicate:** unchanged across phases via `availableToolsForState`; reflection/night windows handled by dispatcher (`runner/dispatcher.ts:1014-1035`).
- **Handler / engine mutation / scheduler / Night:** full chain traced in stages 2–12; no new mutation seam introduced here.
- **Persisted state + invariants:** machine condition/hours, storage quality, ledger balances and work-order history persist in state; `assertStateInvariants` runs on validated ticks and persisted reads.
- **Observation / alert:** terminal score exposed through scoring/NAV reads; `get_profit_levers` advertises levers but does not prove a set margin.
- **Ledger / NAV settlement:** `scoreFarmRun` dual basis (`engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`); bankruptcy gate shared with dispatcher.
- **Callers / rollback / duplicates / units:** prior-cycle guard paths are source-verified as non-destructive; a second-season replay was not executed.
- **Evidence boundary:** source arithmetic can prove the dead 2.5 ac/h rate, absent clamp/frost seam, fleet-wide crop-scope fallback and contract fallback, but cannot prove a dispatcher run succeeded or that the set is profitable on seed 3.

## Finding references

- `BDL-001`..`BDL-013` — the source-verified defects that distort any hand-derived P&L; economic verdict therefore **Not verifiable**.
