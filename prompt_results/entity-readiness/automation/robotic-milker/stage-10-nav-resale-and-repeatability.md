# Stage 10 — NAV, resale and repeatability (robotic milker, rerun3)

Verified current: capital and service post once to equipment/cash and appear in the automation NAV bucket; condition and rule binding persist across seasons. No resale tool exists (shared automation gap). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital in NAV | `scoring.ts#automationCapitalCents`, equipment bucket | source-verified | pass |
| Service posts once | `serviceAutomationAsset` single posting | source-verified | pass |
| No double count | separate automation bucket | source-verified | pass |
| Persistence | asset record stores condition/year; rules in state | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status` across year boundary.
- **Handler:** annual maintenance and nightly labour posted by `automation.ts`.
- **Ledger/NAV:** one posting per event; condition scaled in NAV.

## Findings / now-fixed

- No new finding; no resale/liquidation tool (shared automation gap, see auto-scraper A-F3).
- Now-fixed: no double counting with structures/power buckets.
