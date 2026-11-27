# Stage 3 — Rule setup and enabling tools (claim refuted)

**Verdict: Fully functional — the advertised "seam gap" is not present in current source.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `set_milking` **is** in `AUTOMATION_RULE_KINDS` | `src/farmbench/engine/state/advanced-systems-state.ts:370-377` (item `:376`) | source-verified |
| `set_automation` validates against that list | `tools/registry/operations.ts:365`; `advanced-systems-state.ts:392` | source-verified |
| `lat.md` agrees it is schedulable | `lat.md/scheduler.md:61`, `lat.md/entity-readiness-implementation.md:31` | committed-artifact |
| `assetForRule(state,'set_milking',herdId)` is also a parlor-capacity lookup | `src/farmbench/engine/scheduler/capacity.ts:263` | source-verified |

## Full trace

- **Public tool / exact schema.** `set_automation(kind='set_milking', herdId, assetId?)` is accepted; it is not a gap.
- **Handler.** Rule persisted with exact asset binding; Night `runNightAutomations` resolves the rule to a serviced `robotic_milker` asset via `assetForRule` (`automation.ts:523-528`).
- **Night caller.** `runNightAutomations` comments explicitly say `set_milking` reaches the robotic milker through the rule-bound path (`:520-522`, `:584-585`).
- **State + invariants.** Rule list validated (`invariants-advanced-systems.ts:180`).
- **Observation / alert.** Unbound rule → advisory notice.
- **Ledger / NAV.** No posting for rule setup.
- **Exact source symbols.** `AUTOMATION_RULE_KINDS` `advanced-systems-state.ts:370`; `assetForRule` `automation-assets.ts:294`; `set_automation` `operations.ts:365`.
- **Evidence class.** source-verified (plus committed-artifact docs); no runtime probe.

## §3 specific checks

- **RM-01 (High):** the brief's stage-3 instruction ("`set_milking` is NOT a member … advertised but unreachable") is stale and contradicted by source and current docs. Correct it; do not file a false capability gap.
- `assetForRule` serves double duty as a parlor-capacity gate (`capacity.ts:263`), as the brief notes — verified.
