# Stage 6: System order

Is `CANONICAL_SYSTEM_ORDER` unchanged and does no realism system enter a standard tick?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Every tick |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: engine constant.
- Registration/availability: `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:33-50`) and
  `standardSystemNames` (`engine/systems.ts:142`).
- Handler: `runTick` validates order (`validateSystemOrder`, `tick.ts:144`) and, when
  `expected` is supplied, demands an exact name set (`assertSameSystemSet`,
  `tick.ts:127-141`).
- Engine mutation: systems run in the fixed order.
- Scheduler/Night caller: `endPhase` → `runTick` (`lat.md/architecture.md:23`).
- Persisted state/invariants: system set is cached under a versioned key
  (`facade.ts#SYSTEM_SET_CACHE`).
- Observation/alert: n/a.
- Ledger/NAV: indirect.
- Source symbol: `tick.ts:33`, `:127`.
- Evidence class: source-verified.

There is no flag that appends a system: any divergence throws rather than silently changing
physics.
