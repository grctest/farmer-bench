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
