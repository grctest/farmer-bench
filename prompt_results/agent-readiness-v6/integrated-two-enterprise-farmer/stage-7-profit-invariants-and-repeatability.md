# Stage 7 — Profit, invariants and repeatability

Stage verdict: **Not verifiable**.

## Scope

Both domains valid through the year, combined NAV and shared costs, repeat the seam cycle.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Trace recorded in the cited source symbols listed below; no separate additional evidence. | source-verified |
| Reachable | Both domains valid through the year, combined NAV and shared costs, repeat the seam cycle. | source-verified |
| Executed | Reads: `assertStateInvariants`, `scoreFarmRun`, `buildObservation`, `activeDomains`. | source-verified |
| Effective | No dedicated integration tool; validation and scoring are engine-side. | source-verified |
| Observable/recoverable | Observations and NAV breakdown expose both enterprises. | source-verified |
| Settled/durable | Cash and lots post once each (source-verified); no fixed-seed two-enterprise margin was measured. | source-verified |
| Repeatable/economical | Run two seam cycles and assert both domains stay valid with no duplicate cash or nutrient credit. / Drop one domain mid-year; assert the partner's remaining work/costs settle without orphaned state. | source-verified |

## Complete trace

- **Public tool / action and schema:** Trace recorded in the cited source symbols listed below; no separate additional evidence.
- **Registration and availability predicate:** Both domains valid through the year, combined NAV and shared costs, repeat the seam cycle.
- **Handler:** Reads: `assertStateInvariants`, `scoreFarmRun`, `buildObservation`, `activeDomains`.
- **Engine mutation:** No dedicated integration tool; validation and scoring are engine-side.
- **Scheduler / Night caller:** Fixed system set advances both domains in canonical order across the year boundary.
- **Persisted state and invariants:** Mixed-domain invariants hold at every commit/tick (source-verified).
- **Observation / alert:** Observations and NAV breakdown expose both enterprises.
- **Ledger / NAV / settlement:** Cash and lots post once each (source-verified); no fixed-seed two-enterprise margin was measured.

Exact source symbols: src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/active-domains.ts#activeDomains.

## Positive path

Run two seam cycles and assert both domains stay valid with no duplicate cash or nutrient credit.

## Negative / guard path

Drop one domain mid-year; assert the partner's remaining work/costs settle without orphaned state.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
