# Stage 11 — Failure modes and recovery (auto feeder, rerun3)

Verified current: scale-not-met, cap-exceeded, insufficient cash, duplicate, unbound/advisory rule, no power, worn condition, failed Night execution and no-feed all produce specific non-destructive rejections with an actionable path; no failed automation mints inventory or cash. Verdict: mostly functional (AF-03 log flag).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Purchase failures | `buyAutomationAsset` codes | source-verified | pass |
| Duplicate failure | `ALREADY_INSTALLED` | source-verified | pass |
| Advisory/unbound | `no_execution_seam`, `no_enabled_rule` | source-verified | pass |
| No power / worn | `power_unavailable`, `assetForRule` condition filter | source-verified | pass |
| No-feed | `AUTOMATION_NO_FEED` note, no draw | source-verified | pass; AF-03 |

## Full trace

- **Tool/action:** failing buy/service/set/Night paths.
- **Handler:** all gates before posting; notices name enabling tools.
- **Recovery:** feed inventory, service, refuel, bind rule; no destructive side effects.

## Findings / now-fixed

- AF-03 carried here: a no-feed night can be logged `applied:true` despite no work.
- Now-fixed: no failed automation mints inventory or cash at source.

## Renewal (current source, 2026-11-30)

**Stage 11 — Failure modes and recovery (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
