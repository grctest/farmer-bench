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
