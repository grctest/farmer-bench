# Stage 10 — NAV, resale and repeatability

**Verdict: Mostly functional.** Capital/service appear once in equipment/cash; year-boundary persistence is structural. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 18,000,000¢ capital + 900,000¢ service posted once | `automation-profiles.ts:81-82`; `automation-assets.ts:179-195`, `:458-466` | source-verified |
| NAV equipment bucket from profiles | `src/farmbench/engine/scoring.ts:223` | source-verified |
| Condition/rule persist across yearIndex | `extendedSystems.automationAssets`, `state.automation.rules` | source-verified |

## Full trace

- **Public tool / exact schema.** Status tools read persisted assets.
- **Handler.** Balanced postings; no double count with structures/power.
- **Night caller.** Night maintenance/labour once per day.
- **State + invariants.** Fleet cap 20.
- **Observation / alert.** Status shows due service.
- **Ledger / NAV.** Equipment bucket counted once.
- **Exact source symbols.** `buyAutomationAsset` `automation-assets.ts:142`; `scoreFarmRun` `scoring.ts`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Second-season proof is structural only; economic viability not established.
