# Stage 6 — Manure overlap

`apply_manure` (`*`) only where the opening makes it reachable; species/profile units, `calculateManureNutrients`, incorporation/volatilization, setbacks/winter flags, soil pools, compliance records.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manureToolEntries` (`registry/manure.ts`) |
| Reachable | conditional | requires an accumulated herd/manure stock; the standard diversified farm opening must be checked at runtime |
| Executed | pass | `calculateManureNutrients` (`manure-application.ts`) |
| Effective | pass | `hoursToIncorporation` accepted (`manure.ts:396`) |
| Observable/recoverable | pass | rejection codes for setbacks/winter rule |
| Settled/durable | pass | compliance records persisted |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `apply_manure`.
- Registration/availability: one entry.
- Handler: `manureToolEntries`.
- Engine mutation: field N/P/K via `applyNutrients`; compliance manure records.
- Scheduler/Night caller: none specific.
- Persisted state/invariants: `manureApplicationRecords`.
- Observation/alert: `get_nutrient_status`; MRTN tool counts manure credit (`observe.ts:778-786`).
- Ledger/NAV: none direct (manure already accumulated).
- Source symbols: `calculateManureNutrients` `engine/manure-application.ts`; `manureIncorporationTiming`; `manureVolatilizationLossFraction`.
- Evidence class: source-verified (symbols); reachability of a herd on the fixed opening **not verified**.

Double counting is guarded: the MRTN read subtracts recorded manure once through `authoritativeCreditedNRecommendation` (`observe.ts:780-796`), the same function the builder uses.

Verdict: **Partially functional** (reachability limit documented).
