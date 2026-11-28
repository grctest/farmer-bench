# Step 1 — Claim inventory (implemented / partial / planned)

Claims extracted from `README.md` and the non-test `lat.md/` corpus, each tagged against current source. [source-verified]

| Claim | Source anchor | Status |
|---|---|---|
| Benchmark is partial; scripted driver is a regression tool | `README.md:3-7` | Implemented (accurate) |
| No-op run writes no scored archive | `README.md:33`, `cli/commands/run.ts` | Implemented (scoped to no-op only) |
| Adapters not integrated into complete N×M evaluation | `README.md:48` | Implemented (accurate caveat) |
| `evaluateValidityGates` returns V1–V9 plus V10 only with ranked evidence | `lat.md/design-decisions.md:57`, `validity/gates.ts:190-236` | **Implemented — now accurate** |
| Scored drivers persist a run store, manifest and archive | `lat.md/remediation-state.md:19,21`, `cli/commands/run.ts#persistScoredRun` | **Implemented — now documented** |
| `event` response scores are advisory and never folded into score | `lat.md/testing-readiness.md:17,23`, `engine/events.ts#scoreEventResponse` | Implemented |
| `lat.md/` is a focused snapshot, not a journal | `AGENTS.md`, `lat.md/lat.md` | Partially — testing-readiness still inventories audit folders |
| `check` script gates structure (file-size, function-size, cycles, …) | `package.json#scripts.check`, `scripts/check-*.ts` | Implemented but **red** (see step 6) |
| Documentation tracks audit folder names and prompt counts | `lat.md/testing-readiness.md:5,9` | Planned/artifact — should not be in the graph |
| Larger splits and renames are documented proposals | `lat.md/code-quality-improvements.md:46-53` | Planned (correctly labeled) |

No gate was loosened and no test deleted to produce these tags. [source-verified]
