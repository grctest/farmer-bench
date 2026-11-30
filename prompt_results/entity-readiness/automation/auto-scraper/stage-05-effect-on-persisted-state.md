# Stage 5 — Effect on persisted state (auto scraper, rerun3)

Verified current: `applyAutomationEffect` executes the `auto_scraper` branch — `autoScraping` multiplies accumulated herd manure by 0.6 from real persisted state. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 0.6 manure multiply | `automation-effects.ts#autoScraping` (`:250-266`, `*0.6`) | source-verified | pass |
| Real state mutation | `herd.manureKg = Math.max(0, ...)` for scoped herds | source-verified | pass |
| No note-only effect | effect state differs → `didWork` true | source-verified | pass |

## Full trace

- **Tool/action:** Night rule execution.
- **Handler:** reduces persisted manure on targeted herds; bounded at 0.
- **Ledger/NAV:** manure stock value changes with quantity; no cash mint.
- **Observation:** scraping note in `buildObservation`.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
