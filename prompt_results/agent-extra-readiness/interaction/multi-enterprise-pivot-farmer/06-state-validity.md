# 06 — State validity

**Question:** confirm the post-pivot state still passes invariant checks with no partial fields.

## Contract (lat.md)

- `lat.md/simulation.md#Farm state and invariants`: `assertStateInvariants` is the fail-fast gate;
  `facade.endPhase` runs it on the night close (or every tick when `validateAlways` is set), and
  snapshot reads run it too.
- `lat.md/state-model.md#Active domains`: `domainCapabilityMap` distinguishes intentionally absent
  state from misconfigured state, and `assertDomainCapabilities` fails when a domain claims to be
  enabled without proving state.

## Live caller chain

- `assertStateInvariants` is reached from `facade.endPhase` (`facade.ts:344` → `runTick` →
  `tick.ts` `options.validate`), from run creation/restore (`facade.ts:222,282`), and on snapshot
  reads.
- `assertDomainCapabilities` is reached from `facade.ts:223,283,338,388`.
- `runTick` always runs the cheap `assertSummaryInvariants` tier on every tick (`tick.ts`).

## What works (runtime-probed, seed `"1"`)

- Immediately after the four pivot tool calls (bee colony, herd purchase, machine purchase, land
  buyout): `assertDomainCapabilities` PASS and `assertStateInvariants` PASS.
- After 9 `end_phase` calls (including night closes, where the full gate runs) plus 3 reflection
  `end_day` calls, advancing from day 1 morning to day 4 afternoon (tick 13):
  `assertStateInvariants` PASS.
- Every phase advance returned `OK` (the two non-`OK` results in the raw log were expected
  reflection transitions handled by `end_day`, not invariant failures).
- No partial state is produced by a purchase: the tool result returns a complete `FarmState` and
  the dispatcher commits it atomically.

## What is broken or missing for an AI agent

- Nothing broken: the post-pivot state is valid through multi-day ticking.
- Design observation: `assertDomainCapabilities` is near-tautological because both `enabled` and
  `present` are derived from the same state field (`enabled = state.livestock.length > 0`,
  `present = Array.isArray(state.livestock)`). It can catch a malformed seam (e.g. non-array)
  but cannot catch a domain that is "enabled" with semantically empty data. `assertStateInvariants`
  remains the substantive gate.

## How to fix

- No fix needed for this lens. Optional hardening: make `assertDomainCapabilities` assert against
  an independent capability declaration rather than re-deriving `enabled` from the same field.

## Evidence

- `source-verified`: `facade.ts:222-223,282-283,338,388`; `tick.ts:83`; `active-domains.ts:155`.
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts` (seed `"1"`), outputs in
  [verification.md](verification.md).

