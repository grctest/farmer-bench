# Stage 1 — Orientation

Stage verdict: **Fully functional by source**.

## Scope

`get_herd_status`, `get_processor_queue`, `manage_markets action=weight`, care-due observations, processing-slot notices.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_herd_status`, `get_processor_queue`, `manage_markets action=weight`, care-due observations, processing-slot notices. | source-verified |
| Reachable | `get_herd_status` (foundation.ts:112), `get_processor_queue` (markets.ts:1506), `manage_markets` (market-rhythm.ts:24) with actions enable/calendar/bid/weight. | source-verified |
| Executed | Registered once each; `manage_markets` maps `hog`/`swine`/`pig` to the hog weight class (market-rhythm.ts:63-94). | source-verified |
| Effective | Reads derive from herd weight, processor slots and market rhythm state. | source-verified |
| Observable/recoverable | `buildObservation` care-due and deadline views; `get_processor_queue` exposes remaining daily slots. | source-verified |
| Settled/durable | No ledger write. | source-verified |
| Repeatable/economical | A hog agent reads herd weight, a target-weight class and processor slots before committing to a grow-out. / Unsupported species for `manage_markets action=weight` returns `VALIDATION_ERROR` with no state change. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_herd_status`, `get_processor_queue`, `manage_markets action=weight`, care-due observations, processing-slot notices.
- **Registration and availability predicate:** `get_herd_status` (foundation.ts:112), `get_processor_queue` (markets.ts:1506), `manage_markets` (market-rhythm.ts:24) with actions enable/calendar/bid/weight.
- **Handler:** Registered once each; `manage_markets` maps `hog`/`swine`/`pig` to the hog weight class (market-rhythm.ts:63-94).
- **Engine mutation:** Reads derive from herd weight, processor slots and market rhythm state.
- **Scheduler / Night caller:** No mutation; forecast/rhythm reads are phase-gated but available in M/A/E.
- **Persisted state and invariants:** Read-only; processor queue reflects Night receivables.
- **Observation / alert:** `buildObservation` care-due and deadline views; `get_processor_queue` exposes remaining daily slots.
- **Ledger / NAV / settlement:** No ledger write.

Exact source symbols: src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries; src/farmbench/tools/registry/markets.ts; src/farmbench/engine/observe.ts#buildObservation.

## Positive path

A hog agent reads herd weight, a target-weight class and processor slots before committing to a grow-out.

## Negative / guard path

Unsupported species for `manage_markets action=weight` returns `VALIDATION_ERROR` with no state change.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
