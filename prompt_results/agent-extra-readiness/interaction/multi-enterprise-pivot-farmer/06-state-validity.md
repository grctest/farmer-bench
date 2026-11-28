# Stage 6 — State validity

**Status: WORKS.** Post-pivot state still passes the invariant gate with no partial fields.
*Evidence: source-verified.*

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (106+) composes
cross-cutting rules and per-domain delegates (`assertLivestockState`,
`assertDiversifiedState`, `assertExpansionState`, `assertAdvancedSystemsState`, ...). Live
callers: `facade.ts#createRun` (run creation), restore, and `endPhase` on validated Night
close (`runTick:102-104`). `assertDomainCapabilities` (`active-domains.ts:110-118`) adds
an enabled-without-present check. Seed-1 pivot probe completed tool calls without a
harness error or invariant throw. *source-verified + runtime-probed.*

The missing `bees`/`farm` capability rows (stage 4) are a *coverage* gap, not a
partial-field invariant failure: no validator asserts bee-specific seams.
