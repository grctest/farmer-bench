# Stage 4: Idempotency

Is a repeated completion of the same zone a no-op?

**Verdict: Partially functional.** The C path is a strict no-op; the D/E path is not guarded internally.

| Trace field | Evidence |
|---|---|
| Tool/schema | `applyZoneCompletion` (`zone-commit.ts:75-77`); `applyZoneDECommit` (`crop-zone-commit.ts:191-215`) |
| Registration/availability | C from `scheduler/index.ts:1064`; D/E from `scheduler/index.ts:1084` and `:2467` |
| Handler | C returns `{ state, order, committed:false, event:null }` with the identical order reference on replay |
| Engine mutation | none on replay (C); D/E has no commit-bit read |
| Scheduler/Night caller | caller commits the bit at `scheduler/index.ts:1071` then calls D/E at `:1084` regardless of `result.committed` |
| Persisted state/invariants | `committedZones` appended once by `commitZone` (`work-orders.ts:1345-1357`) |
| Observation/alert | none |
| Ledger/NAV | D/E can move inventory/lots (harvest) or consume inputs |
| Source symbol | `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` |
| Evidence class | source-verified |

The retry path for C cannot double-apply: the bit is checked first and re-commit returns the same reference. For D/E, `applyZoneDECommit` relies entirely on the caller's `newlyCompletedZones` diff and on per-operation stand checks (e.g. plant returns early when a stand exists). Harvest, fertilize and spray have no such universal guard: if the same zone is re-diffed as newly complete, inventory/nutrient effects can apply twice. Recorded as FB-06-02 (Medium) and FB-06-04 (Low).
