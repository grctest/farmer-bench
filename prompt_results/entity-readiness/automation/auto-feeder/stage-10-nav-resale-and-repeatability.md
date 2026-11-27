# Stage 10 — NAV, resale and repeatability

**Verdict: Mostly functional.** Capital/service appear once in equipment/cash; second-season persistence is structural, not runtime-proved.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Capital debited to `equipment`, service too | `automation-assets.ts:179-195`, `:458-466` | source-verified |
| NAV uses asset profile for equipment bucket | `src/farmbench/engine/scoring.ts:223` | source-verified |
| Condition/service/rule persist across ticks/year | `extendedSystems.automationAssets`, `state.automation.rules` | source-verified |
| No double count with structures/power buckets | distinct ledger accounts | source-verified |

## Full trace

- **Public tool / exact schema.** Status tools read persisted assets.
- **Handler.** Purchase/service ledger postings are balanced once.
- **Night caller.** Night maintenance/labour charges post once per day (`automation.ts:388-389`).
- **State + invariants.** Asset count ≤20.
- **Observation / alert.** Status reports service due and load.
- **Ledger / NAV.** Equipment bucket counted once in scoring; power/generator assets are separate kinds.
- **Exact source symbols.** `buyAutomationAsset` `automation-assets.ts:142`; `serviceAutomationAsset` `:444`; `scoreFarmRun` `scoring.ts`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- No second-season runtime proof; structural persistence only.
- Economic viability not established.
