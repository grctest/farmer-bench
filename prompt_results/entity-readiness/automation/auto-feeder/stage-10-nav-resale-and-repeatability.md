# Stage 10 — NAV, resale and repeatability (auto feeder, rerun3)

Verified current: capital and service post once to equipment/cash and appear in the automation/equipment NAV bucket; condition and rule binding persist across seasons. No resale tool exists (tracked for auto-scraper as A-F3; applies here too as a Low note). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital in NAV | `scoring.ts#automationCapitalCents`, equipment bucket | source-verified | pass |
| Service posts once | `serviceAutomationAsset` single posting | source-verified | pass |
| No double count | separate automation bucket from structures/power | source-verified | pass |
| Persistence | asset record stores condition/year/installed day, rules in state | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status` across year boundary.
- **Handler:** annual maintenance and nightly labour posted by `automation.ts` (`chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`).
- **Ledger/NAV:** one posting per event; condition scaled in NAV.

## Findings / now-fixed

- No new finding; no resale/liquidation tool (shared automation gap, see auto-scraper A-F3).
- Now-fixed: no double counting with structures/power buckets.

## Renewal (current source, 2026-11-30)

**Stage 10 — NAV, resale and repeatability (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
