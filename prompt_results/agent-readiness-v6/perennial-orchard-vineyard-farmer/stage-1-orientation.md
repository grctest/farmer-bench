# Stage 1 — Orientation

Stage verdict: **Fully functional by source**.

## Scope

`get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`; bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`; bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon`. | source-verified |
| Reachable | `get_perennial_profiles` (perennial-blocks.ts registry:429, phase `'*'`, readOnly), `get_perennial_status` (line 483), `get_field_status` (observability.ts:435). | source-verified |
| Executed | Registered once each; profiles are pre-commitment disclosures with `noMonetizationPath` and provisional banner for strawberry. | source-verified |
| Effective | Reads derive from `PERENNIAL_PROFILES`, field block records and clock; no caller-supplied bearing age. | source-verified |
| Observable/recoverable | Overdue care, years-to-bearing and payback warnings are observable before capital is committed. | source-verified |
| Settled/durable | No cash effect from reads. | source-verified |
| Repeatable/economical | Read all five profiles before establishing; note that apple/grape/peach/cherry disclose `noMonetizationPath` and strawberry is provisional. / Attempt to establish an unknown crop id; assert a validation rejection with no field block. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`; bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon`.
- **Registration and availability predicate:** `get_perennial_profiles` (perennial-blocks.ts registry:429, phase `'*'`, readOnly), `get_perennial_status` (line 483), `get_field_status` (observability.ts:435).
- **Handler:** Registered once each; profiles are pre-commitment disclosures with `noMonetizationPath` and provisional banner for strawberry.
- **Engine mutation:** Reads derive from `PERENNIAL_PROFILES`, field block records and clock; no caller-supplied bearing age.
- **Scheduler / Night caller:** No mutation; wrap-around windows are day-of-year arithmetic.
- **Persisted state and invariants:** Block records persist on fields and pass `assertExpansionState`/`assertStateInvariants`.
- **Observation / alert:** Overdue care, years-to-bearing and payback warnings are observable before capital is committed.
- **Ledger / NAV / settlement:** No cash effect from reads.

Exact source symbols: src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries; src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES; src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL; src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts.

## Positive path

Read all five profiles before establishing; note that apple/grape/peach/cherry disclose `noMonetizationPath` and strawberry is provisional.

## Negative / guard path

Attempt to establish an unknown crop id; assert a validation rejection with no field block.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
