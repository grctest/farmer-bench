# Safe-integer quantity farmer

Audit of FarmBench under one lens: every inventory quantity and money field
stays a non-negative safe integer. Evidence setup: seed 42, current ruleset,
opening scenario "standard diversified farm", horizon 365 days. Runtime status:
**not re-probed** (no dispatcher probe was authorized); findings are
source-verified unless labelled historical.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: **unchanged**
(Partially functional). The invariant hub does sweep a concrete list of
inventory, money, ledger and work-order fields for safe non-negative integers at
every tool commit, and ledger account totals and NAV outputs are asserted at
their write seams. But `assertSafeInteger` is only called at a few write sites,
the unit converters return unrounded floating-point values, and only
`toScaledInteger` rounds. A caller that stores a converted t/cwt/kg value without
scaling can therefore produce a fractional quantity that the hub then rejects as
a whole-commit failure rather than rounding it; the enhancement pass confirmed a
live caller for this in the post-harvest processing line.

Technical result: the invariant is live and fail-fast, with a Medium rounding
gap and a Low structural-coverage gap. Economic result: not assessed at runtime.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

See `findings-and-fixes.md`.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Unit conversion](stage-2-unit-conversion.md)
3. [Rate application](stage-3-rate-application.md)
4. [Money postings](stage-4-money-postings.md)
5. [Guard invocation](stage-5-guard-invocation.md)
6. [Hub assertion](stage-6-hub-assertion.md)
7. [Long-season accumulation](stage-7-long-season-accumulation.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

## Primary sources

- `lat.md/core-primitives.md#Money and rounding`,
  `lat.md/invariants.md#Invariant hub`, `lat.md/finance.md`,
  `lat.md/engine-support.md`.
- `src/farmbench/core/money.ts#assertSafeInteger`,
  `#assertNonNegativeInteger`.
- `src/farmbench/core/units.ts#toScaledInteger`, `#convertByFactor`.
- `src/farmbench/engine/state/invariants.ts#assertNonNegative` (`1411-1538`).

## What was not done

No `bun test`, no check chain, no model provider, no lat CLI, no dispatcher
probe, no 365-day season harness.

## Enhancement pass

Re-verified against current source (2026-12-07). Counts: confirmed 1,
corrected 1, invalidated 0, new 0. F-SI-01 was upgraded from a latent path to a
confirmed live caller (`postharvest.ts:486,503-518,539-542,581`); F-SI-02 still
holds. Runtime not re-probed.
