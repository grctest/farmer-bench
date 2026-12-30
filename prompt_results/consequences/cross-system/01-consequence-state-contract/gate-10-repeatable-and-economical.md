# Gate 10 — Repeatable and economical

| Trace element | Value |
|---|---|
| Public tool/action and schema | Full 365/730-day run through the public dispatcher (not executed in this pass) |
| Registration/availability predicate | Same registry for seeds 1/2/3 |
| Handler | `runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `#closePhaseAtRoundLimit` |
| Engine mutation | Deterministic systems ordered by `CANONICAL_SYSTEM_ORDER` |
| Scheduler/Night caller | `systems.ts#createStandardSystems`; `runTick` asserts exact system set |
| Persisted state | Canonical hashing (`core/canonical.ts#canonicalStringify`, `#canonicalHash`); snapshot dedup |
| Observation/alert | Deterministic ordering (`byId`, `compareCodeUnits`) |
| Recovery action | Separate from viability: costed recovery does not mint cash |
| Buyer/disposal gate | Same gate at seeds 2/3 |
| Ledger/NAV settlement | Terminal NAV `holding` for completed, `forced` otherwise |
| Exact source symbol(s) | `tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `dispatcher.ts#invokeTool`, `#invokeToolCore`, `#closePhaseAtRoundLimit`; `core/canonical.ts` |
| Evidence class | source-verified (determinism contracts) / **not runtime-verified** |

**Gate verdict: Not verifiable at runtime.** The determinism and system-set
contracts are source-verified, and no test/lint/provider was run. A 730-day
carryover or seeds 2/3 rerun was not executed, so "terminates without harness
faults" is unproven in this pass. Technical support is assessed separately from
economic viability in `README.md`.
