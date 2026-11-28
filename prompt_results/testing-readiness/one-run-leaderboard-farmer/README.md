# One-run leaderboard farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers from the current tree.

**Docs read (non-test):** `lat.md/validity.md#Publication gates`, `lat.md/remediation-state.md#Publication and validity`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/validity-evidence.md#Coverage and methodology`, `lat.md/design-decisions.md#Gameability resistance`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Publication path | Result | Evidence |
| --- | --- | --- |
| Smallest-run floor | HELD — V10 uses `Math.min(runCount)`, floor 5 | `publish-gate.ts:96-110`; `rankability.ts:6,77` `S`,`R` |
| Null knobs fail closed | HELD — V1 requires non-null knobs | `gates.ts:275-313` `S` |
| Missing verifiers | HELD — `publishable:false` with named gate | `gates.ts:299,390` `S` |
| One-run rank | HELD — a missing board now fails closed at V10 with 0 attempts | `publish-gate.ts:76-85` `S` |
| Evidence parity | HELD — ≥9 gate results required | `evidence.ts:90-97` `S` |

**Bottom line:** the publication gate is fail-closed end-to-end; three Low evidence/type/citation items remain. Ranked detail in `findings-and-fixes.md`.
