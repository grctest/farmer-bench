# Stage 6 — Condition decay and service

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `useAutomationAsset` decrements condition by 1 per executed night; undefined when worn out | `automation-assets.ts` | source-verified |
| `serviceAutomationAsset` restores to 100 at 180,000¢ | `automation-assets.ts`, profile `automation-profiles.ts:70` | source-verified |
| `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives alert | `automation-assets.ts` | source-verified |
| Worn-out asset stops executing until serviced | `automation.ts:564-572` (`wornAssets`) | source-verified |

## Full trace

- **Public tool/schema:** `service_automation` (assetId); `get_automation_status`.
- **Registration/availability:** requires an owned asset.
- **Handler:** `useAutomationAsset` on execution decrements condition; `serviceAutomationAsset` posts 180,000¢ and restores 100.
- **Engine mutation:** condition value; worn assets skipped in Night pass (`wornAssets`).
- **Scheduler/Night:** decay on executed nights via `runNightAutomations`.
- **Persisted state/invariants:** condition; `state/invariants.ts:104`.
- **Observation/alert:** due-service alert when condition ≤10 (`operations.ts:955`).
- **Ledger/NAV:** service fee posts once; capital in equipment NAV.
- **Exact symbols:** `useAutomationAsset` / `serviceAutomationAsset` `automation-assets.ts`; `AUTOMATION_SERVICE_DUE_CONDITION_PCT` `automation-assets.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Decay/service exact constants (pass). Worn asset stops executing (pass). Alert at 10% (pass).
