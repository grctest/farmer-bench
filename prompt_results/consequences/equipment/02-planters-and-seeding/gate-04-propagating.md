# Gate 4 — Propagating

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery-system.ts#workingMachineId]]`, `pauseWorkOrder`; stand error carried into crop growth |
| Spread path | planter ↔ tractor pair; seed lot consumed; field stand → later harvest yield |
| Evidence class | source-verified (pair pause) / partially verified (yield propagation) |

Assessment: a planter or tractor breakdown pauses the same order because
`brokenUnit` checks both bound and working ids (`machinery-system.ts:556-573`).
Population error is folded into the persisted stand at completion (per
`lat.md/machinery-labor.md`, `applyCropWorkOrderCompletion`); the exact yield
consequence downstream was not re-read in this pass.
