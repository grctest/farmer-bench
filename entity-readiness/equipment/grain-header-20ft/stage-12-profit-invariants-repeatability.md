# Stage 12 — Profit, invariants and repeatability

**Verdict:** Partially functional. State, loss history and sale survive ticks and year boundaries; invariants hold. Header-specific economics cannot be verified from source-only, and two advertised costs (switch hour, storm/cold loss) do not accrue.

## Persona basis
Seed none executed (runtime not re-probed). The committed reference seeds 1–3 (`docs/reference/scripted-year-baseline.json`, README/CHANGELOG) are committed artifacts only and are **not** header profitability evidence. Ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks, 4 phases. Evidence: source-verified + committed-artifact; no runtime success claimed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Clock / tick durability | `runTick` (`engine/tick.ts#runTick`) advances clock, runs canonical system order (`#CANONICAL_SYSTEM_ORDER`: events `:29`, scheduler `:30`, machinery `:35`, finance `:40`), invariants at end | source-verified |
| Acquisition + lead time | `buy_machine` (`registry/machinery.ts:309-505`), `availableDay` gate (`machine-capability.ts:93-104`) | source-verified |
| Operation / switch / fuel / service | `applyMachineWear` (`machinery.ts:175-198`), `rollBreakdown` (`:224-241`), `machineFuelBurnL` (`:971-995`), switch only reported (F-02), service via `runScheduledMaintenance` (`machinery-system.ts:1139+`) | source-verified |
| Mismatch / storm / repair costs | 18% mismatch unreachable (F-05); storm/cold skip header (F-08); repair posts once (`machinery-repair.ts:236-262`, F-07b) | source-verified |
| Settlement | graded sales (`market-sale-paths.ts`), equipment sale/auction (`registry/machinery.ts:511-632`, `registry/machinery-auction.ts`), capital gains account (`ledger.ts`) | source-verified |
| Observation | `buildObservation` (`observe.ts`), alerts/deadlines with enabling tools (`observe-alerts.ts`) | source-verified |
| Persisted state + invariants | `assertStateInvariants` (`invariants.ts`) on every tick and persisted read (`persistence/persisted-json.ts#parsePersistedState`); snapshot hash (`facade.ts#stateHash`); ledger balance (`ledger.ts#assertLedgerBalanced`); unique IDs (`:795`); non-negative money (`core/money.ts`) | source-verified |
| Ledger / NAV | `postLedgerEntry` (`ledger.ts`); `scoreFarmRun`/`computeNav` machinery bucket (`scoring.ts:461-462,510,549,571`); dual basis (`#FORCED_LIQUIDATION_HAIRCUTS`) | source-verified |
| Repeat season | carry-over (`:MACHINE_HOLD_DAYS`, `#AUTO_CANCEL_PAUSED_DAYS`, `#autoResumeDecision` in `scheduler/carry-over.ts`); year-index stamped lay-up/cold (`machinery-system.ts:1037-1038,1092-1117`); condition/resale persist across year via machine record | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Header, loss history, receivable survive next tick | lot `combineLossApplied` + `harvestReport` persisted (`crop-completion.ts:1152-1214`); machinery resale persisted (`machinery.ts:286-315`); invariants on every tick (`invariants.ts`) | source-verified | Settled / Repeatable | PASS |
| Year boundary durability | `layUpYearIndex`, `lastColdExposureYearIndex`, `yearIndex` on notices/orders (`machinery-system.ts:1037-1038,1092-1117`); `absoluteRunDay` (`core/calendar.ts`) | source-verified | Repeatable | PASS |
| Scoring counts header asset/disposal | `scoring.ts:461-462` sum of `resaleValueCents`; sale removes machine and posts gain/loss (`registry/machinery.ts:597-606`) | source-verified | Settled | PASS |
| Guard paths fail safely (wet, wrong crop, broken, full bin) | wet `FIELD_NOT_TRAFFICABLE`/work-window; wrong crop `IMPLEMENT_INCOMPATIBLE`; broken `MACHINE_OUT_OF_SERVICE`; bin `storageCapacityAvailable` | source-verified | Effective | PASS (except F-04 non-combine) |
| 365-day fixed-seed run can reach terminal state without harness faults | no probe executed; reference artifact is committed-artifact only; source-level tick ordering and invariants present | source-verified structure only | Repeatable | NOT VERIFIABLE from source-only |
| One-hour switch and switch economics charged | not consumed (F-02) | source-verified | Effective | FAIL |
| Header profitability from small-grain sales | no fixed-seed header-specific run; published 800000¢ basis mismatch (F-01); 18% mismatch loss unreachable (F-05) | source-verified + committed-artifact | Effective | NOT VERIFIABLE |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (F-02/F-05/F-08) · Observable PASS · Settled PASS · Repeatable PARTIAL (profitability not verifiable).

## Findings
F-01, F-02, F-05, F-08, F-11 (observability). See `findings-and-fixes.md`.

## Separate results
- **Technical support:** Partial — the header is a live fleet entity through acquisition, operation, wear, repair and sale, but several advertised mechanics are not enforced/charged.
- **Economic viability:** Not verifiable source-only. Do not infer from the scripted reference or any single seed.
