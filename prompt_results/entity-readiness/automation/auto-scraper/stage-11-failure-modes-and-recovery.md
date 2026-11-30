# Stage 11 — Failure modes and recovery (auto scraper, rerun3)

Verified current: scale-not-met, cap-exceeded, insufficient cash, duplicate, advisory/unbound rule, no power, worn condition and failed Night execution all produce specific non-destructive rejections with an actionable path; no failed automation mints inventory, manure or cash. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Purchase failures | `buyAutomationAsset` codes | source-verified | pass |
| Duplicate failure | `ALREADY_INSTALLED` | source-verified | pass |
| Advisory/unbound | `no_execution_seam`, `no_enabled_rule` | source-verified | pass |
| No power / worn | `power_unavailable`, `assetForRule` condition filter | source-verified | pass |
| Worn recovery | `service_automation` restores to 100 | source-verified | pass |

## Full trace

- **Tool/action:** failing buy/service/set/Night paths.
- **Handler:** all gates before posting; notices name enabling tools (A-F2 resolved).
- **Recovery:** service, refuel, bind rule, reduce herd; no destructive side effects.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Failure modes and recovery (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
