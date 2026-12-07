# Stage 5 - Transport

Compare `sell`, `auction`, `processor_delivery`, `cull_livestock` and `send_to_processing` for the
transport condition/hours actually used, mortality/shrink, welfare violation and price effect.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_livestock sell` (`src/farmbench/tools/livestock/registry-livestock.ts:2820-2849`); auction (`src/farmbench/tools/livestock/registry-livestock-depth.ts:335-420`); processor delivery (`src/farmbench/engine/livestock-processing.ts:1118-1151`). |
| Reachable | Pass | Live-head sale gate runs before transport pricing (`registry-livestock.ts:2777-2779`). |
| Executed | Pass | `transportWelfare` called on each path (`livestock-welfare.ts:331`). |
| Effective | Pass | Shrink and mortality feed `payoutMultiplier` (`livestock-welfare.ts:348-376`); processor floor rejects below standard (`livestock-processing.ts:1131-1150`). |
| Observable | Pass | Result returns `condition`, `hours`, `transportScore`, `shrinkPct`, `mortalityPct`, `issues`, `violation`. |
| Settled | Pass | Effective head reduced by `mortalityHead` (`livestock-processing.ts:1146-1148`). |
| Repeatable | Pass | Deterministic. |

## Trace

- Tool/schema: transport `transportCondition|transport`, `transportHours|hours`.
- Handler: `registry-livestock.ts` sell, `registry-livestock-depth.ts` auction,
  `processorTransportSettlement` (`livestock-processing.ts:1118`).
- Engine mutation: head/value removal, revenue.
- Scheduler/Night caller: pickup outcome (`livestock-health.ts:399-465`).
- Persisted state/invariants: movements.
- Observation/alert: welfare violation reasons.
- Ledger/NAV: cash/receivables at settlement.
- Source symbols: `transportWelfare` `src/farmbench/engine/livestock-welfare.ts:331`,
  `processorTransportSettlement` `src/farmbench/engine/livestock-processing.ts:1118`.
- Evidence class: source-verified.

## Notes

Caller transport labels are validated against the allowed set (`registry-livestock.ts:2822-2835`,
`registry-livestock-depth.ts:337-346`) and used on the sell/auction paths I traced. Caller price/grade
labels are not trusted: `commissionBps`/`shrinkPct` are echoed as ignored
(`registry-livestock.ts:2765-2767`, `registry-livestock-depth.ts:384-390`). The processor path is the
one with a hard welfare floor rather than a pure multiplier.
