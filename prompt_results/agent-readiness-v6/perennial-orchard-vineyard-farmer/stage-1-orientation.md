# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`; bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon` and overdue-care alerts before capital is committed.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | eight public block tools registered once. | source-verified |
| Reachable | reads provider-visible; field/block state prerequisites. | source-verified |
| Executed | `PERENNIAL_PROFILES` and alerts project persisted block state. | source-verified |
| Effective | `noMonetizationPath`/`paybackBeyondHorizon` disclose long-payback profiles. | source-verified |
| Observable/recoverable | Overdue care and years-to-bearing observable. | source-verified |
| Settled/durable | read-only; NAV via separate read. | source-verified |
| Repeatable/economical | read-only and repeatable; bearing-age arithmetic disclosed (F17-01). | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`.
- **Registration and availability predicate:** `perennialBlockToolEntries`; reads phase `'*'`.
- **Handler:** Profiles/status project catalog and block state.
- **Engine mutation:** None.
- **Scheduler / Night caller:** Read-only; care windows Night-derived.
- **Persisted state and invariants:** `assertExpansionState` validates block seams.
- **Observation / alert:** `perennialPaybackAlerts` and status carry years-to-bearing/payback warnings.
- **Ledger / NAV / settlement:** Read-only; `perennialStandValueCents` is advisory to NAV.

Exact source symbols: src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries; src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-113; src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts; src/farmbench/engine/crop-valuation.ts#perennialStandValueCents.

## Positive path

Read profiles and status; confirm strawberry bears at age 1 while apple/grape/peach/cherry disclose payback beyond horizon.

## Negative / guard path

Attempt to read a status for an unoccupied field; assert specific rejection with no capital effect.

## Findings raised in this stage

F17-01 is disclosed here (bearing-age impossibility). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
