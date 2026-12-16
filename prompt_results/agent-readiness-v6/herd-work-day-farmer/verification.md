# Verification - herd-work-day-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `schedule` posts cash before any session work | source-verified |
| Caller skill args are echoed only on rejection | source-verified |
| Weigh uses species-specific cull weight fallback | source-verified |
| Drench withdrawal propagates through the sale gate | source-verified |
| `advanceHerdWorkNight` runs from `createLaborSystem` | source-verified |
| `bodyConditionScore`/`conditionDrift` have production callers | source-verified |

## Not proved

- Dispatcher success of each herd-work action (runtime).
- Actual weight/condition changes from a session.
- Profitability of the muster program.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: book a session and never run it; verify cash is debited (HW-01). Then run it and verify the response lacks `ignoredArgs` when `skill` was supplied (HW-02).
