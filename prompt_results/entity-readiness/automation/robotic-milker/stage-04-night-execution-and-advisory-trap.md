# Stage 4 — Night execution and the advisory trap

**Verdict: Mostly functional.** Same gated Night path as the feeder; `applied` flag over-inclusive. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runNightAutomations` default seed `'farmbench'` | `src/farmbench/engine/automation.ts:374-378` | source-verified |
| No serviced asset → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | `automation.ts:529-543` | source-verified |
| Power/backup gate → `power_unavailable` | `automation.ts:545-560` | source-verified |
| `applied: notes.length > 0` | `automation.ts:577`, `:621` | source-verified |

## Full trace

- **Public tool / exact schema.** Evening `set_automation`; Night is passive.
- **Handler.** `executeAutomationAsset` evaluates effect before wear, so a dry/no-herd milker keeps condition (`automation.ts:117-140`).
- **Night caller.** `runTick`.
- **State + invariants.** Rule/asset state persists.
- **Observation / alert.** Advisory and power notices name enabling tools.
- **Ledger / NAV.** Annual maintenance/labour charged in the Night pass.
- **Exact source symbols.** `runNightAutomations` `automation.ts:374`; `executeAutomationAsset` `:117`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Advisory-only rule is not treated as a working loop by state mutation (no effect, no wear), but the log can mark it applied — RM-03 (Medium).
