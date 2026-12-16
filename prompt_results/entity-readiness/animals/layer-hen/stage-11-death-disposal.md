# Stage 11 - Death, disposal and disease failure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` depopulate/disease actions; `dispose_deadstock` through the livestock registry | source-verified | pass |
| Reachable | `advanceHerdForTick` calls `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` on the Night path | source-verified | pass |
| Executed | Mortality removes integer head and carries mortality debt; value removal goes through `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | source-verified | pass |
| Effective | Depopulation requires an explicit positive count or `all: true` (`livestock-systems.md`; handler refuses a missing count) | source-verified (prompt + doc) / handler not re-read | partial |
| Observable | Death write-offs post through `livestockWriteOffEntries`; deadstock sale gate refuses | source-verified | pass |
| Settled | Write-off entries are ledger-balanced; a depopulated herd cannot keep laying | source-verified (code shape) | partial |
| Repeatable | `assertStateInvariants` rejects negative head and duplicate ids | source-verified | pass |

**Verdict.** Partial: normal mortality and depopulation gating are live; the HPAI control-zone + once-only indemnity path was not executed. See `findings-and-fixes.md` L-F6.
