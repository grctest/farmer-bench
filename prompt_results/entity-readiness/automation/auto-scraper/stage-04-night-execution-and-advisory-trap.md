# Stage 4 — Night execution and the advisory trap (auto scraper, rerun3)

Verified current: `runNightAutomations` executes only when a serviced, powered, rule-bound asset exists; otherwise advisory/power/unbound notices and no state change. Verdict: fully functional at this stage.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Advisory when no asset | `automation.ts` `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | source-verified | pass |
| Power gate | `power_unavailable` notice + no state change | source-verified | pass |
| Unbound asset idle | `boundAssetIdsForRules` → `no_enabled_rule` | source-verified | pass |
| No op note handling | `NO_OP_EFFECT_CODES` + `didWork` in `executeAutomationAsset` | source-verified | pass |

## Full trace

- **Tool/action:** Night phase.
- **Handler:** `executeAutomationAsset` computes `didWork`; wear only on real work.
- **Observation:** advisory/power notices; no wear or cash on no-op.

## Findings / now-fixed

- No current finding at this stage. (The shared `applied` note-count issue is tracked for the feeder/milker; the scraper's 0.6 effect always changes state when a target has manure, so no no-op log issue arises here.)

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
