# Stage 12: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed `farmer-bench-audit-subsoiler`,
ruleset `standard`, opening scenario `default` (40-acre starting lease), horizon
365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/high-draft diesel/maintenance/repair/lay-up post once | `src/farmbench/tools/registry/machinery.ts:1267-1285`; scheduler fuel post; `machinery-system.ts:2746-2800`; `machinery-repair.ts:416`; `machinery-system.ts:2530-2545` | Balanced per event | source-verified |
| Measured compaction relief and crop response | `crop-operations.ts:1925-1945`; `soil-grading.ts:549-551`; `crop-completion-harvest.ts:700` | Wired, magnitude seed-dependent | source-verified (wiring) |
| Ending NAV reconciles | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery `814-817` | From persisted state | source-verified |
| Second-year persistence of condition/compaction/drainage | persisted `MachineState`/`FieldState`; `deepCompactionCarryover` `src/farmbench/engine/soil-grading.ts:158-180` | Fields persist; no second year executed | source-verifiable, not proven |
| Invariants/ledger/tick guards | `assertStateInvariants` `src/farmbench/engine/state/invariants.ts`; `postLedgerEntry` `src/farmbench/engine/ledger.ts`; `runTick` `src/farmbench/engine/tick.ts` | Contracts intact; not driven | source-verified |
| Entity profitability | none | Not provable from one seed or a reference margin | not established |

## Technical vs economic

- Technical: supported end to end with the gaps in stages 5, 6, 8 and 9.
- Economic: a deep pass has a measured, persisted benefit but the highest draft
  fuel and shank wear of the tillage entities. Whether a fixed-seed season
  profits needs the declared run; it was not executed.
