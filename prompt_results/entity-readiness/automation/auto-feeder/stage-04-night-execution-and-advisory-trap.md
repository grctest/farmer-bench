# Stage 4 — Night execution and the advisory trap

**Verdict: Mostly functional.** Execution is asset- and power-gated; the `applied` flag is over-inclusive. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runNightAutomations` default seed `'farmbench'` | `src/farmbench/engine/automation.ts:374-378` | source-verified |
| Non-irrigation rule requires serviced asset | `automation.ts:523-543` | source-verified |
| `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, no state change | `automation.ts:529-543` | source-verified |
| Power gate returns `power_unavailable` + notice | `automation.ts:545-560` | source-verified |
| `applied: outcome.notes.length > 0` | `automation.ts:577`, `:621` | source-verified |

## Full trace

- **Public tool / exact schema.** No direct tool; Evening `set_automation` commits the rule before `end_phase`; Night is passive.
- **Handler / engine mutation.** `executeAutomationAsset` (`:117-140`) evaluates effect first, wears condition only if `didWork` (state changed or a non-no-op note), avoiding wear on idle assets.
- **Night caller.** `runTick` calls the Night pass.
- **State + invariants.** Execution log stored in result; rule/asset state persists.
- **Observation / alert.** Advisory/power notices disclose next tool.
- **Ledger / NAV.** Annual maintenance and labour charged in the Night pass (`:388-389`).
- **Exact source symbols.** `runNightAutomations` `automation.ts:374`; `executeAutomationAsset` `:117`; `applyAutomationEffect` `automation-effects.ts:507`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Advisory-only rule is not counted as a working loop by the engine's `applied` field? **No** — `applied` is derived from note count, so a no-op note can be logged as applied; AF-03 (Medium). The *state* is unchanged, so no money/feed is minted.
- Control Night with no asset/power/input leaves state unchanged at source. Pass.
