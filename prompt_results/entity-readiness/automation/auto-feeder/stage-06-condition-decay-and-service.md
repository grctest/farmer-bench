# Stage 6 — Condition decay and service

**Verdict: Fully functional.** Wear -1/night, service to 100 at 180,000¢, due alert at 10%. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `useAutomationAsset` decrements condition by 1; undefined at ≤0 | `src/farmbench/engine/automation-assets.ts:227-250` | source-verified |
| `serviceAutomationAsset` restores 100 for annual maintenance | `automation-assets.ts:444-485` | source-verified |
| `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` | `automation-assets.ts:488` | source-verified |
| Worn-out asset never returned by `assetForRule` | `automation-assets.ts:294-309` (`conditionPct>0`) | source-verified |

## Full trace

- **Public tool / exact schema.** `service_automation(assetId)` (`tools/registry/operations.ts:896`); no caller condition value.
- **Handler.** Wear applied only on real work (`automation.ts:135-138`); service posts `equipment`/`cash` once and sets condition 100.
- **Night caller.** `runNightAutomations`.
- **State + invariants.** Condition bounded 0–100.
- **Observation / alert.** `automationServiceObservation` publishes `serviceDue`, `wornOut`, `serviceDueDay`, enabling tool `service_automation`.
- **Ledger / NAV.** Service fee posted once; asset stays in equipment bucket.
- **Exact source symbols.** `useAutomationAsset` `automation-assets.ts:227`; `serviceAutomationAsset` `:444`; `AUTOMATION_SERVICE_DUE_CONDITION_PCT` `:488`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- A worn-out asset stops executing until serviced. Pass.
- Service restoration reads profile fee, not caller price. Pass.
