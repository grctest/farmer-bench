# Stage 7 - Profit

**Agent goal:** reward avoiding smoke and punish ignoring it, or show smoke is inert.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | harvest / sale / clean_storage / contracts |
| Registration / availability | `registry-livestock-bees-actions.ts:1465`, `registry-apiary-harvest.ts:62` |
| Handler | storage settlement + harvest |
| Engine mutation | taint, grade, forage, contract forage scale |
| Scheduler / Night caller | apiary TickSystem |
| Persisted state / invariants | colony taint and inventory lots |
| Observation / alert | smoke alert, grade, forage index |
| Ledger / NAV | clean-storage cost, lower honey value |
| Source symbol | `src/farmbench/engine/apiary-quality.ts:62`, `:78`, `:160` |
| Evidence class | source-verified wiring; **runtime not re-probed** |

## Trace

Smoke is not inert: it lowers forage (less nectar), raises taint (lower grade and price) and
lowers the contract forage scale. So avoiding smoke protects revenue and cleaning storage recovers
some grade at a real cost. Because apiary direct actions are not smoke-gated (F40-1), the agent can
still harvest and treat in heavy smoke, so the *labor* dimension is not restricted. No fixed-seed
365-day run was executed, so the realised profit effect is unmeasured.

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: mechanics yes; profitability **not runtime-probed**.
- Effective: direction verified; magnitude unmeasured.
- Observable/recoverable: yes via clean storage.
- Settled/durable: yes.
- Repeatable/economical: designed, not measured.

**Verdict: partially functional / not fully verifiable** without a runtime probe.
