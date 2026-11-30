# Stage 4 — Night execution and the advisory trap (auto feeder, rerun3)

Verified current: `runNightAutomations` executes only when a serviced, powered, rule-bound asset exists; otherwise `no_execution_seam`/`power_unavailable`/`no_enabled_rule` with no state change. The `applied` flag still over-reports no-op notes (AF-03). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Advisory when no asset | `automation.ts` `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | source-verified | pass |
| Power gate | `power_unavailable` notice + no state change | source-verified | pass |
| Unbound asset idle | `boundAssetIdsForRules` → `no_enabled_rule` | source-verified | pass |
| `applied` correctness | `applied: outcome.notes.length > 0` (`automation.ts:579`, `:623`) | source-verified | AF-03 |

## Full trace

- **Tool/action:** Night phase; no direct tool.
- **Handler:** `executeAutomationAsset` computes `didWork` (`:134-137`), but the log discards it and uses note count.
- **Persisted state:** advisory notices only when no work; no cash/wear on no-op.
- **Observation:** advisory/deadline notices in `buildObservation`.

## Findings / now-fixed

- AF-03 (Medium): propagate `didWork` into `applied`; classify `AUTOMATION_NO_FEED` as not applied.
- Now-fixed: advisory-only rules are not counted as working loops at the state level (no state change), though the log flag is misleading.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
