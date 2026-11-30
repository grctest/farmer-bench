# Stage 10 — NAV, resale and repeatability (auto scraper, rerun3)

Verified current: capital and service post once to equipment/cash and appear in the automation NAV bucket; condition and rule binding persist across seasons; no resale/liquidation tool exists (A-F3). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital in NAV | `scoring.ts#automationCapitalCents`, equipment bucket | source-verified | pass |
| Service posts once | `serviceAutomationAsset` single posting | source-verified | pass |
| No double count | separate automation bucket | source-verified | pass |
| Persistence | asset record stores condition/year; rules in state | source-verified | pass |
| Resale tool | no `sell_automation` in `src/farmbench/tools` | source-verified | A-F3 |

## Full trace

- **Tool/action:** `get_automation_status` across year boundary.
- **Handler:** annual maintenance and nightly labour posted by `runNightAutomations`.
- **Ledger/NAV:** one posting per event; condition scaled in NAV; no cash recovery path.

## Findings / now-fixed

- A-F3 (Low): add an engine-quoted `sell_automation` handler or document the sunk capital bucket.
- Now-fixed: no double counting with structures/power buckets.

## Renewal (current source, 2026-11-30)

**Stage 10 — NAV, resale and repeatability (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
