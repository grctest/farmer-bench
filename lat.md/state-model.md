# State model

FarmState is a stable core plus optional extended systems, wrapped in canonical envelopes for hashing and replay.

The split keeps standard-run hashes frozen while realism and advanced systems extend state additively. See [[simulation#Farm state and invariants]] for validation and [[spatial-realism]] for zone and grid data. Concretely, `FarmState = FarmCore & Partial<ExtendedFarmSystems>` with `schemaVersion` 1; absent extension keys are omitted from canonical JSON, which is exactly why adding optional systems does not shift a standard hash.

## Core and extensions

Always-present farm data lives in the core; optional enterprises live in extended systems. Adding a required core field is a breaking change — new subsystems should be optional extensions instead.

[[src/farmbench/engine/state/types.ts#FarmCore]] holds clock, fields, finance, ledger, markets, and scheduling state, while [[src/farmbench/engine/state/types.ts#ExtendedFarmSystems]] holds optional enterprises. [[src/farmbench/engine/state/types.ts#FarmState]] combines them with absent keys canonically omitted, which is what keeps standard hashes stable.

The core is fully read-only and always available without existence checks: clock, finance, land parcels, machinery, structures, inventory, fields, herds, apiary, events, obligations, programs, ledger, notices, scheduled items and work orders. `types.ts` is a compatibility hub — it re-exports shapes owned by the seam modules (see [[state-seams]]) rather than defining them, so importers keep working while ownership moves to the module that maintains each shape. Optional extensions include `water`, `runConfig`, `gridQuality`, `negotiation`, `competitors` and `upkeep`. The grid module adds `gridQuality` by module augmentation in [[src/farmbench/engine/spatial/grid-tick.ts#GridQualityState]] so the core file itself never imports raster structures; the seam is only written by grid-enabled runs.

## Canonical envelopes

Boundary state and evidence use key-order-stable canonical JSON hashed with a fixed prefix, not a kind-tagged envelope.

[[src/farmbench/core/canonical.ts#canonicalStringify]] with [[src/farmbench/core/canonical.ts#canonicalHash]] and [[src/farmbench/core/canonical.ts#sha256HexUtf8]] is the committed contract: [[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]] hashes the state, ledger and event payloads on commit, while [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]] recomputes the digest on read and [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] rejects an invalid row. Key order is UTF-16 code-unit order through [[src/farmbench/core/canonical.ts#compareCodeUnits]], and [[src/farmbench/core/canonical.ts#CANONICAL_VERSION]] fixes the schema version; insertion order never changes a digest.

[[src/farmbench/engine/state/canonical.ts#toCanonical]] and its `parseCanonicalEnvelope` / `encodeCanonical` / `hashCanonical` / `roundTripCanonical` siblings wrap a payload in a `version` + `kind` + opaque `payload` record with key-order-independent hashing, but no production seam currently calls them. They remain opt-in helpers: do not read the persistence boundary as a typed-envelope exchange.

## Model canonicalization

Model-level envelope helpers form an opt-in codec exercised by property tests rather than by the boundary serializer.

[[src/farmbench/engine/state/model-canonical.ts#toModelCanonical]], [[src/farmbench/engine/state/model-canonical.ts#hashModel]] and [[src/farmbench/engine/state/model-canonical.ts#roundTripModel]] specialize the generic envelope functions for model-level checks; their only live callers are in [[tests/property/engine/state-canonical.test.ts]], which proves encode/decode and key-order stability.

[[src/farmbench/engine/state/model-canonical.ts#StateModelMap]] enumerates the 14 models with an explicit round-trip contract — field, machine, inventory lot, structure, herd, apiary, parcel, ledger, market, work order, notice, scheduled item, event and finance. The kind parameter is typed as `keyof StateModelMap`, so a mismatched payload/kind pair is a compile-time error rather than a runtime surprise. The `StateModelKind` union keeps a `field` payload from being hashed as a `machine` by mistake; these checks compare canonical bytes across catalog versions rather than object identity.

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
