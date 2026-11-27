# Stage 7 — Profit and repeatability

Stage verdict: **Not verifiable**.

## Scope

Two offering/settlement cycles, denied coverage, exhausted caps, duplicate annual settlement, retirement, invariant durability.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Trace recorded in the cited source symbols listed below; no separate additional evidence. | source-verified |
| Reachable | Two offering/settlement cycles, denied coverage, exhausted caps, duplicate annual settlement, retirement, invariant durability. | source-verified |
| Executed | Reads: `scoreFarmRun`, `environmentalQualityBreakdown`, `landEnterpriseNavBucket`, `assertStateInvariants`. | source-verified |
| Effective | No dedicated profit tool; scoring and invariants are engine-side. | source-verified |
| Observable/recoverable | NAV and obligations are observable. | source-verified |
| Settled/durable | Cash/inventory post once per event (source-verified); no fixed-seed diversified persona margin was measured. | source-verified |
| Repeatable/economical | Run two offering/settlement cycles; assert caps, idempotency and liabilities reconcile. / Repeat an annual settlement after retirement; assert `NOT_FOUND`/`ALREADY_SETTLED` with no duplicate cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** Trace recorded in the cited source symbols listed below; no separate additional evidence.
- **Registration and availability predicate:** Two offering/settlement cycles, denied coverage, exhausted caps, duplicate annual settlement, retirement, invariant durability.
- **Handler:** Reads: `scoreFarmRun`, `environmentalQualityBreakdown`, `landEnterpriseNavBucket`, `assertStateInvariants`.
- **Engine mutation:** No dedicated profit tool; scoring and invariants are engine-side.
- **Scheduler / Night caller:** Night systems run in fixed order; manual annual tools have idempotency stamps.
- **Persisted state and invariants:** Invariants survive ticks and the year boundary; proxy lanes are advisory and labeled.
- **Observation / alert:** NAV and obligations are observable.
- **Ledger / NAV / settlement:** Cash/inventory post once per event (source-verified); no fixed-seed diversified persona margin was measured.

Exact source symbols: src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/scoring.ts#environmentalQualityBreakdown; src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path

Run two offering/settlement cycles; assert caps, idempotency and liabilities reconcile.

## Negative / guard path

Repeat an annual settlement after retirement; assert `NOT_FOUND`/`ALREADY_SETTLED` with no duplicate cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
