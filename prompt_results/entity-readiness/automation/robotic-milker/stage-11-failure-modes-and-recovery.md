# Stage 11 — Failure modes and recovery

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. RM-03 affects failure reporting only.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Scale-not-met / cap-exceeded / insufficient cash rejected specifically | `automation-assets.ts`, purchase handler | source-verified |
| Unbound/advisory rule honest notice | `automation.ts:531-545` | source-verified |
| No power → `power_unavailable`; worn-out → skip | `automation.ts:547-572` | source-verified |
| Failed Night execution mints no inventory/cash/milk | `automation-effects.ts`, `automation.ts` | source-verified |
| `applied` may misreport no-op as applied | `automation.ts:579/:623` (RM-03) | source-verified |

## Full trace

- **Public tool/schema:** `buy_automation`, `set_automation`, `service_automation`, `get_automation_status`.
- **Registration/availability:** each failure path reachable by a correct agent.
- **Handler:** specific rejection codes; no state/cash on failure; advisory/power notices with enabling tools.
- **Engine mutation:** none on failure; wear only on real execution.
- **Scheduler/Night:** failure logged in execution log (RM-03 may mark applied).
- **Persisted state/invariants:** execution log; `state/invariants.ts:104`.
- **Observation/alert:** actionable recovery path disclosed.
- **Ledger/NAV:** no cash/inventory/milk mint on failure.
- **Exact symbols:** `buyAutomationAsset` `automation-assets.ts`; `runNightAutomations` `automation.ts`; `applied` `:579`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

All rejection codes specific/non-destructive (pass). Actionable path present (pass). No mint on failure (pass). `applied` misreport (RM-03) is a reporting gap.
