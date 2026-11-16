# State model

FarmState is a stable core plus optional extended systems, wrapped in canonical envelopes for hashing and replay.

The split keeps standard-run hashes frozen while realism and advanced systems extend state additively. See [[simulation#Farm state and invariants]] for validation and [[spatial-realism]] for zone and grid data.

## Core and extensions

Always-present farm data lives in the core; optional enterprises live in extended systems.

[[src/farmbench/engine/state/types.ts#FarmCore]] holds clock, fields, finance, ledger, markets, and scheduling state, while [[src/farmbench/engine/state/types.ts#ExtendedFarmSystems]] holds optional enterprises. [[src/farmbench/engine/state/types.ts#FarmState]] combines them with absent keys canonically omitted, which is what keeps standard hashes stable.

## Canonical envelopes

State, scores, and evidence serialize through typed canonical envelopes.

[[src/farmbench/engine/state/canonical.ts#toCanonical]] wraps a payload with a kind tag, and [[src/farmbench/engine/state/canonical.ts#hashCanonical]] hashes the encoded form. [[src/farmbench/engine/state/canonical.ts#parseCanonicalEnvelope]] rejects mismatched kinds, and [[src/farmbench/engine/state/canonical.ts#roundTripCanonical]] proves encode/decode stability.

## Model canonicalization

Domain models use a parallel canonical path for model-level hashing and round-trips.

[[src/farmbench/engine/state/model-canonical.ts#toModelCanonical]] encodes a model payload, [[src/farmbench/engine/state/model-canonical.ts#hashModel]] hashes it, and [[src/farmbench/engine/state/model-canonical.ts#roundTripModel]] validates identity. These back schema and fixture checks.

## Opening scenarios

Run openings are explicit scenarios, with one canonical standard opening.

[[src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID]] names the default and [[src/farmbench/engine/state/opening-scenarios.ts#SEED_VARIED_OPENINGS]] lists varied starts. [[src/farmbench/engine/state/opening-scenarios.ts#loadOpeningScenario]] resolves one, and [[src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState]] builds state from it.

## Active domains

Optional enterprises activate from state presence, not from configuration flags.

[[src/farmbench/engine/active-domains.ts#hasDomain]] and [[src/farmbench/engine/active-domains.ts#activeDomains]] resolve what is live, and [[src/farmbench/engine/active-domains.ts#domainCapabilityMap]] reports capabilities. [[src/farmbench/engine/active-domains.ts#assertDomainCapabilities]] fails if a dependent system runs without its domain.

## NAV views

State-level NAV helpers wrap the scoring fold for snapshots and reports.

[[src/farmbench/engine/state/nav.ts#navFor]] returns a basis-tagged value, and [[src/farmbench/engine/state/nav.ts#terminalNavCents]] applies the terminal rule. [[src/farmbench/engine/state/nav.ts#assessNavAcrossStates]] compares bases, while [[src/farmbench/engine/state/nav.ts#detailedNavSync]] returns per-zone and per-lot lines.
