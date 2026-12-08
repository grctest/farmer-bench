# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tick boundary | `src/farmbench/engine/facade.ts#createRun` -> `#endPhase` -> `src/farmbench/engine/tick.ts#runTick`; `CANONICAL_SYSTEM_ORDER` + `assertSameSystemSet` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (delegates to `observe-alerts.ts`, `observe-views.ts`); poultry readout `poultryFlockObservation` is called live in `observe-alerts.ts` | source-verified |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`; cash/receivables/inventory/NAV post through the ledger | source-verified |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` includes assets and liabilities | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persistence | Run store commits each phase (`src/farmbench/persistence/run-store.ts#openRunStore`) | source-verified |
| Repeatability | No runtime probe was run; second-cycle behaviour is inferred from state design, not proven | not verifiable |

## Trace

Starter purchase -> feed/water/bedding/vet/chores -> daily egg dozens -> graded sale -> spent-hen cull -> manure -> receivables -> NAV -> `scoreFarmRun`. Year boundary uses `yearIndex` ordinals; batches and poultry cycle live on the herd and survive phase snapshots.

## Findings

- Economic viability: **not established** from source. Egg reference price 320c/dozen is low-confidence, and the layer registration trap (LH-F01) can dominate a season's economics.
- Repeatability risk: molt memory (`moltCount`), batch ages and the 540-day calibrated horizon exceed a 365-day run, so a second season is where the age decline and spent-hen cull become decisive; this needs a fixed-seed multi-year probe to confirm.
- Technical support is substantial but not complete: LH-F01 (High), LH-F03, LH-F04a, LH-F08b, LH-F10 and NEW-01 materially change what a layer season can earn. (Enhancement pass: LH-F02 was invalidated - heat already reduces egg units through `effectiveYieldMultiplier`.)

Suggested probe (requires operator authorisation): fixed seed 1, `realism_v1`, layers-only opening, 365 days, collect/sell daily, register at day 1, compare eggs and NAV with and without registration.
