# Stage 3 — Rule setup and enabling tools

**Verdict: Fully functional.** Source-verified; runtime not re-probed. RM-01 **resolved**.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `set_milking` IS a member of `AUTOMATION_RULE_KINDS` (no gap) | `engine/state/advanced-systems-state.ts:370-379` (`:376`) | source-verified |
| `set_automation` validates against this list | `tools/registry/operations.ts:365` | source-verified |
| `assetForRule(state,'set_milking',herdId)` binds dairy-parlor asset | `automation.ts:525-530`, `scheduler/capacity.ts:263` | source-verified |
| Night routes `set_milking` to robotic-milker asset | `automation.ts:522-530`, `:586-587` | source-verified |

## Full trace

- **Public tool/schema:** `set_automation` with `kind='set_milking'`, herdId, assetId?.
- **Registration/availability:** validates against `AUTOMATION_RULE_KINDS`; unbound is advisory.
- **Handler:** `set_automation` (`operations.ts:365`) accepts the kind; `assetForRule` selects the milker.
- **Engine mutation:** rule record with binding.
- **Scheduler/Night:** Night pass resolves bound asset (`automation.ts:525`).
- **Persisted state/invariants:** rule record; `state/invariants.ts:104`.
- **Observation/alert:** enabling tool named if unbound.
- **Ledger/NAV:** no cash at setup.
- **Exact symbols:** `AUTOMATION_RULE_KINDS` `advanced-systems-state.ts:370/:376`; `assetForRule` `automation.ts:525`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Brief's claimed "advertised but unreachable" gap is stale (RM-01 resolved, source-verified). `set_milking` reachable through `set_automation` (pass). Dairy-parlor capacity lookup also uses `assetForRule` (pass).
