# Stage 4 — Night execution and the advisory trap

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding RM-03.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runNightAutomations` (default `'farmbench'`) calls rule only when serviced, powered asset exists | `automation.ts:522-562` | source-verified |
| Else `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, no state change | `automation.ts:531-545` | source-verified |
| `didWork` excludes no-ops via `NO_OP_EFFECT_CODES` | `automation.ts:54-58`, `:134-137` | source-verified |
| `applied` = `notes.length > 0` | `automation.ts:579`, `:623` | source-verified |

## Full trace

- **Public tool/schema:** `run_night_automations` / Night orchestration.
- **Registration/availability:** Night pass requires bound `set_milking` rule.
- **Handler:** resolves asset (`:525`), checks power (`:547`), wear (`:564`), calls `executeAutomationAsset` (`:573`), logs `applied` (`:579`).
- **Engine mutation:** stamp effect only when executed; no-op may be logged applied (RM-03).
- **Scheduler/Night:** via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** execution log; `state/invariants.ts:104`.
- **Observation/alert:** advisory/power notices with enabling tool.
- **Ledger/NAV:** no cash on advisory/no-op; wear only on real execution.
- **Exact symbols:** `runNightAutomations` `automation.ts`; `NO_OP_EFFECT_CODES` `:54`; `didWork` `:134`; `applied` `:579/:623`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Advisory-only rule not silently counted as working loop (pass). `applied` over-reports no-ops (RM-03, Medium). No state change on advisory (pass).
