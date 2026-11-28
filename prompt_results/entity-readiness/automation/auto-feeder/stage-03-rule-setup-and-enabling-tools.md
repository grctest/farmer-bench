# Stage 3 — Rule setup and enabling tools

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AUTOMATION_RULE_KINDS` includes `auto_feeder` | `engine/state/advanced-systems-state.ts:370-379` (`:373`) | source-verified |
| `set_automation` validates against this list | `tools/registry/operations.ts:365` | source-verified |
| `assetForRule` binds `auto_feeder` to matching asset | `automation-assets.ts`, `automation.ts:525-530` | source-verified |
| Unbound rule reported as advisory with enabling tool | `automation.ts:531-545` (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`) | source-verified |

## Full trace

- **Public tool/schema:** `set_automation` (kind, herdId, assetId?) with `kind='auto_feeder'`.
- **Registration/availability:** rule tools require an owned asset for execution; unbound is advisory only.
- **Handler:** `set_automation` validates kind against `AUTOMATION_RULE_KINDS` (`operations.ts:365`); `assetForRule` selects the asset (`automation.ts:525`).
- **Engine mutation:** rule record with binding; no state change when advisory.
- **Scheduler/Night:** Night pass reads bound rules (`automation.ts`).
- **Persisted state/invariants:** rule records; `state/invariants.ts:104`.
- **Observation/alert:** enabling tool named in advisory notice (`buy_automation`/`service_automation`).
- **Ledger/NAV:** no cash post at rule setup.
- **Exact symbols:** `AUTOMATION_RULE_KINDS` `advanced-systems-state.ts:370/:373`; `assetForRule` `automation.ts:525`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

`auto_feeder` reachable through `set_automation` (pass). Unbound rule honestly advisory (pass). Enabling tool disclosed (pass).
