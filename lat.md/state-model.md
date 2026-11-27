# State model

FarmState is a stable core plus optional extended systems, wrapped in canonical envelopes for hashing and replay.

The split keeps standard-run hashes frozen while realism and advanced systems extend state additively. See [[simulation#Farm state and invariants]] for validation and [[spatial-realism]] for zone and grid data. Concretely, `FarmState = FarmCore & Partial<ExtendedFarmSystems>` with `schemaVersion` 1; absent extension keys are omitted from canonical JSON, which is exactly why adding optional systems does not shift a standard hash.

## Core and extensions

Always-present farm data lives in the core; optional enterprises live in extended systems. Adding a required core field is a breaking change — new subsystems should be optional extensions instead.

[[src/farmbench/engine/state/types.ts#FarmCore]] holds clock, fields, finance, ledger, markets, and scheduling state, while [[src/farmbench/engine/state/types.ts#ExtendedFarmSystems]] holds optional enterprises. [[src/farmbench/engine/state/types.ts#FarmState]] combines them with absent keys canonically omitted, which is what keeps standard hashes stable.

The core is fully read-only and always available without existence checks: clock, finance, land parcels, machinery, structures, inventory, fields, herds, apiary, events, obligations, programs, ledger, notices, scheduled items and work orders. `types.ts` is a compatibility hub — it re-exports shapes owned by the seam modules (see [[state-seams]]) rather than defining them, so importers keep working while ownership moves to the module that maintains each shape. Optional extensions include `water`, `runConfig`, `gridQuality`, `negotiation`, `competitors` and `upkeep`. The grid module adds `gridQuality` by module augmentation in [[src/farmbench/engine/spatial/grid-tick.ts#GridQualityState]] so the core file itself never imports raster structures; the seam is only written by grid-enabled runs.

## Canonical envelopes

State, scores, and evidence serialize through typed canonical envelopes. Both encoding and hashing ignore object key insertion order.

[[src/farmbench/engine/state/canonical.ts#toCanonical]] wraps a payload with a kind tag, and [[src/farmbench/engine/state/canonical.ts#hashCanonical]] hashes the encoded form. [[src/farmbench/engine/state/canonical.ts#parseCanonicalEnvelope]] rejects mismatched kinds, and [[src/farmbench/engine/state/canonical.ts#roundTripCanonical]] proves encode/decode stability.

Each envelope carries `version` fixed to `CANONICAL_VERSION` from the core canonical module, a non-empty `kind` ([[src/farmbench/engine/state/canonical.ts#toCanonical]] throws on an empty one), and an opaque `payload` decoded by the caller that knows its type. [[src/farmbench/engine/state/canonical.ts#encodeCanonical]] and [[src/farmbench/engine/state/canonical.ts#hashCanonical]] delegate to `canonicalStringify`/`canonicalHash`, so the digest is independent of key order. [[src/farmbench/engine/state/canonical.ts#parseCanonicalEnvelope]] rejects non-objects, unsupported versions, empty kinds and missing payloads before returning the typed record; this is the version gate that lets archived runs be read even after model shapes evolve. [[src/farmbench/engine/state/canonical.ts#roundTripCanonical]] re-parses the encoded JSON and returns the typed payload, which is how fixture checks prove an envelope is stable across serialization. The `kind` tag lets one payload shape be hashed under distinct semantic roles without collision.

## Model canonicalization

Domain models use a parallel canonical path for model-level hashing and round-trips. It is a thin typed wrapper over the generic envelope codec, not a second hashing implementation.

[[src/farmbench/engine/state/model-canonical.ts#toModelCanonical]] encodes a model payload, [[src/farmbench/engine/state/model-canonical.ts#hashModel]] hashes it, and [[src/farmbench/engine/state/model-canonical.ts#roundTripModel]] validates identity. These back schema and fixture checks.

[[src/farmbench/engine/state/model-canonical.ts#StateModelMap]] enumerates the 14 models with an explicit round-trip contract — field, machine, inventory lot, structure, herd, apiary, parcel, ledger, market, work order, notice, scheduled item, event and finance. The kind parameter is typed as `keyof StateModelMap`, so a mismatched payload/kind pair is a compile-time error rather than a runtime surprise. [[src/farmbench/engine/state/model-canonical.ts#encodeModel]] and the other helpers simply specialize the generic functions in [[state-model#Canonical envelopes]], keeping one source of truth for versioning and ordering. Fixture checks compare canonical bytes across catalog versions rather than object identity, so a model can be regenerated safely as long as its canonical form is unchanged. The `StateModelKind` union keeps a `field` payload from being hashed as a `machine` by mistake.

## Opening scenarios

Run openings are explicit scenarios, with one canonical standard opening. Variants are deterministic and invariant-safe; the ledger is never perturbed.

[[src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID]] names the default and [[src/farmbench/engine/state/opening-scenarios.ts#SEED_VARIED_OPENINGS]] lists varied starts. [[src/farmbench/engine/state/opening-scenarios.ts#loadOpeningScenario]] resolves one, and [[src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState]] builds state from it.

There are four listed openings: `standard` with an empty seed, plus `seed-varied-a/b/c` with fixed seeds. `buildStartingState` is returned byte-for-byte for the canonical id; only variants call the internal variation, which draws on the `scenario` RNG stream at day 0. Variation nudges soil water by ±10% of the available range (clamped between wilting point and field capacity), scales nitrate and ammonium by 0.85–1.15×, and scales machine condition by 0.92–1.08× clamped to 20..95 with engine hours advanced 0..120. Unknown ids throw `RangeError`; this pack exists for generalization checks, while comparability runs stay pinned to the canonical opening in [[architecture#Rulesets and comparability]]. [[src/farmbench/engine/state/opening-scenarios.ts#listOpeningScenarios]] is the stable reader; variation never touches cash, ledger or obligations, only soil water/nitrogen and machine condition.

## Active domains

Optional enterprises activate from state presence, not from configuration flags. Capability reports distinguish intentionally absent state from misconfigured state.

[[src/farmbench/engine/active-domains.ts#hasDomain]] and [[src/farmbench/engine/active-domains.ts#activeDomains]] resolve what is live, and [[src/farmbench/engine/active-domains.ts#domainCapabilityMap]] reports capabilities. [[src/farmbench/engine/active-domains.ts#assertDomainCapabilities]] fails if a dependent system runs without its domain.

`farm` is always active. Livestock activates on a non-empty herd, apiary and `bees` on colonies, machinery on the machine list, storage on structures, manure on a filed MMP's `initialFiledAt`, and aquaculture on pond count. [[src/farmbench/engine/active-domains.ts#domainCapabilityMap]] reports both `enabled` and `present`: legacy state legitimately omits a seam, but a domain claiming to be enabled without the state that proves it is an error. This is the guard that keeps a tool from operating on an enterprise whose state seam was never populated; see [[state-seams#Manure and advanced systems]] for where those seams live. `activeEnterpriseDomains` is an exported alias of `activeDomains`, and `hasDomain` simply delegates to it; the alias exists for older callers, not a separate definition.

## NAV views

State-level NAV helpers wrap the scoring fold for snapshots and reports. They label every value with the basis used so holding and forced-liquidation marks cannot be confused.

[[src/farmbench/engine/state/nav.ts#navFor]] returns a basis-tagged value, and [[src/farmbench/engine/state/nav.ts#terminalNavCents]] applies the terminal rule. [[src/farmbench/engine/state/nav.ts#assessNavAcrossStates]] compares bases, while [[src/farmbench/engine/state/nav.ts#detailedNavSync]] returns per-zone and per-lot lines.

The two bases are `holding` (operating NAV via `computeNav`) and `forced` (`forcedLiquidationBreakdown`). [[src/farmbench/engine/state/nav.ts#navFor]] and [[src/farmbench/engine/state/nav.ts#assessNavAcrossStates]] pass returned totals through `assertSafeInteger`, so an unsafe or non-integer money value fails loudly instead of silently corrupting a score. The terminal basis is `holding` only for a completed outcome and `forced` otherwise, and profit is terminal minus opening with the same component rules on both sides. [[src/farmbench/engine/state/nav.ts#detailedNavSync]] delegates to `computeDetailedNav`, whose zone/lot/head readers live in zone observability. Grid-enabled runs feed per-cell closed quality into this path through [[src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor]]; see [[scoring#NAV and outcomes#Single-authority valuation adjustments]]. `openingNavCents` always uses the holding basis (never forced liquidation), and the `NavValue.basis` tag is what lets reports tell the two apart.
