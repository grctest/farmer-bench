# Stage 6 — Condition decay and service

**Verdict: Fully functional.** 6 kW profile aside, wear/service logic is shared and live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `useAutomationAsset` -1/night, undefined at ≤0 | `src/farmbench/engine/automation-assets.ts:227-250` | source-verified |
| `serviceAutomationAsset` restores 100 at 900,000¢ | `automation-assets.ts:444-485`; `automation-profiles.ts:82` | source-verified |
| Due alert at 10% condition | `automation-assets.ts:488`, `:513-536` | source-verified |

## Full trace

- **Public tool / exact schema.** `service_automation(assetId)`; fee from profile.
- **Handler.** Wear only on real work; service posts `equipment`/`cash` once.
- **Night caller.** `runNightAutomations`.
- **State + invariants.** Condition 0–100.
- **Observation / alert.** Service due/worn-out alerts with enabling tool.
- **Ledger / NAV.** Fee posted once; asset stays in equipment bucket.
- **Exact source symbols.** `useAutomationAsset` `automation-assets.ts:227`; `serviceAutomationAsset` `:444`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Worn-out milker stops executing until serviced. Pass.
