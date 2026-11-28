# Stage 4 — Night execution and the advisory trap

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding AF-03 (no-op counted as applied).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runNightAutomations` (default seed `'farmbench'`) calls rule only when serviced, powered asset exists | `automation.ts:522-562` | source-verified |
| Otherwise `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, no state change | `automation.ts:531-545` | source-verified |
| `NO_OP_EFFECT_CODES` excludes no-ops from `didWork` | `automation.ts:54-58`, `:134-137` | source-verified |
| But `applied` = `notes.length > 0` | `automation.ts:579`, `:623` | source-verified |

## Full trace

- **Public tool/schema:** `run_night_automations` / Night orchestration; seed default `'farmbench'`.
- **Registration/availability:** Night pass requires bound rule.
- **Handler:** `runNightAutomations` resolves asset (`:525`), checks power (`:547`), wear (`:564`), calls `executeAutomationAsset` (`:573`), logs `applied` (`:579`).
- **Engine mutation:** real effect only when executed; no-op leaves state unchanged but may be logged applied (AF-03).
- **Scheduler/Night:** Night execution via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** execution log; `state/invariants.ts:104`.
- **Observation/alert:** advisory/power notices with enabling tool.
- **Ledger/NAV:** no cash on advisory/no-op; wear only on real execution.
- **Exact symbols:** `runNightAutomations` `automation.ts`; `NO_OP_EFFECT_CODES` `:54`; `didWork` `:134`; `applied` `:579/:623`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Advisory rule not silently counted as working loop (pass at source). `applied` flag can claim a no-op as applied (AF-03, Medium). No state change on advisory (pass).
