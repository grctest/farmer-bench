# Stage 4 — Night execution and the advisory trap (robotic milker, rerun3)

Verified current: `runNightAutomations` executes only with a serviced, powered, rule-bound milker; otherwise `no_execution_seam`/`power_unavailable`/`no_enabled_rule` with no state change. The `applied` flag still over-reports no-ops (RM-03). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Advisory when no asset | `automation.ts` `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | source-verified | pass |
| Power gate | `power_unavailable` notice + no state change | source-verified | pass |
| Unbound asset idle | `boundAssetIdsForRules` → `no_enabled_rule` | source-verified | pass |
| `applied` correctness | `applied: outcome.notes.length > 0` (`automation.ts:579`, `:623`) | source-verified | RM-03 |

## Full trace

- **Tool/action:** Night phase.
- **Handler:** `executeAutomationAsset` computes `didWork` but the log uses note count.
- **Observation:** advisory/power notices; no wear or cash on no-op.

## Findings / now-fixed

- RM-03 (Medium): propagate `didWork` into `applied`.
- Now-fixed: advisory-only rules are not counted as working loops at the state level.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (robotic milker, rerun3)** is **fully functional** against current source. Live symbols for this path include `AUTOMATION_RULE_KINDS`, `set_automation`, `runNightAutomations`, `assetForRule`, `useAutomationAsset`, `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
