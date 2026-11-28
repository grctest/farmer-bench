# Stage 5 — Effect on persisted state

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding RM-02 (stamp-only).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `applyAutomationEffect` executes `autoMilking` branch | `automation-effects.ts:215-247`, `:519` | source-verified |
| Effect stamps `missedMilkings:0`, `lastMilkDay`, `lastMilkYear`; mints no milk lot | `automation-effects.ts:233` | source-verified |
| Gated collect path is milk authority | `dairy-operations.ts:659-682` | source-verified |
| Stamp consumed by `advanceHerdForTick` | `livestock-tick.ts:809/:821/:1397` | source-verified |

## Full trace

- **Public tool/schema:** no direct effect tool; effect at Night from bound rule.
- **Registration/availability:** requires serviced, powered, bound asset + dairy herd.
- **Handler:** `autoMilking` (`:215`) sets stamps and emits a note that it creates no milk lot.
- **Engine mutation:** herd stamps only; collect path (`dairy-operations.ts:659`) produces graded milk.
- **Scheduler/Night:** nightly via `runNightAutomations`/`runTick`.
- **Persisted state/invariants:** herd stamps; `state/invariants.ts:104`.
- **Observation/alert:** effect note + next enabling tool.
- **Ledger/NAV:** no cash from stamp; collect sale posts cash.
- **Exact symbols:** `autoMilking` `automation-effects.ts:215`; `milkAndBlock` `dairy-operations.ts:461`; `advanceHerdForTick` `livestock-tick.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Effect mutates real herd state (pass). Does **not** mint saleable milk (RM-02, Medium). Stamp consequential via tick (pass). No message-only claim (pass — stamp is persisted).
