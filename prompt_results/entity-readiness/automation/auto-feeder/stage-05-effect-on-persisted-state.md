# Stage 5 — Effect on persisted state (auto feeder, rerun3)

Verified current: `applyAutomationEffect` executes the `auto_feeder` branch — `autoFeed` draws `AUTO_FEED_KG_PER_HEAD=2` kg/head from real inventory and tops up herd feed reserve. An unbound/targetless feeder still draws from every herd (AF-04). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 2 kg/head draw | `automation-effects.ts#autoFeed`, `AUTO_FEED_KG_PER_HEAD=2` | source-verified | pass |
| Real inventory mutation | `autoFeed` filters inventory lots and decrements quantity (`:72-91`) | source-verified | pass |
| Herd reserve credited | `feedReserveKg` + `feedReserveValueCents` (`:105-118`) | source-verified | pass |
| No-feed no-op note | `AUTOMATION_NO_FEED` (`:94-103`) | source-verified | pass |
| Target scope | `scopedHerds(linkedId)` all herds when undefined (`:54-63`) | source-verified | AF-04 |

## Full trace

- **Tool/action:** Night rule execution.
- **Handler:** inventory → herd reserve; value carried proportionally.
- **Ledger/NAV:** feed value moves between inventory and herd reserve; no cash mint.
- **Observation:** delivery note with head/herd count.

## Findings / now-fixed

- AF-04 (Medium): require `linkedId` or cap farm-wide delivery by available feed.
- Now-fixed: the effect is real (not notice-only); no feed is minted.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
