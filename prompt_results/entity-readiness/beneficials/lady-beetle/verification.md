# Verification — Lady beetle (`lady_beetle`)

## Frame

- Seed: 'farmbench' (engine default; standard scheduler passes the run seed)
- Ruleset: standard systems (createStandardSystems), ruleset default
- Opening: late-game opening with the target enterprise already at/above min scale, cash >= capital
- Horizon: 365 days / 1 crop year; a second season is described but not re-run
- Order of work: design docs → persona → source-first trace → stale-claim re-check. No `bun test`, no full check chain, no live model provider.

## Evidence classes used

- **source-verified:** direct reads of `beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `field-work.ts`, `input-schema-fallbacks.json`, `registry.ts`, `tick.ts`, `state/invariants.ts`, `lat.md/precision-agronomy.md`.
- **committed-artifact:** `CHANGELOG.md` remediation entries (dated).
- **runtime-probed:** none. No fixed-seed public-dispatcher probe was authorized; runtime behaviour is **not re-probed**.
- **historical:** stale prior-audit claims, listed below as resolved.

## Now-fixed items (removed from the current finding set)

- The stale claim that `beneficialFieldFactor` is only a read-only scouting helper and that the live suppression path is dead is **resolved**: `agronomy.ts#fieldPestSuppression` (line 441) calls `cropRelevantBeneficialSuppression` → `beneficialSuppression`, and the agronomy tick passes that factor into `fieldPestQuality` at line 1166, which drives harvest quality/settlement. [source-verified]
- Provider-facing schema for `release_beneficials` is **no longer an empty closed object**: `registry.ts` injects a generated closed schema and `input-schema-fallbacks.json` lists `beneficialId`/`beneficial_id`/`fieldId`/`field_id` for the tool. The stale B-F01 "schema hides every argument" claim is resolved. [source-verified]
- Active releases are disclosed to the agent: `activeBeneficialReleaseView` is called live from `observe-alerts.ts` (line 2079), exposing id, targets, days remaining and settlement suppression. [source-verified]
- CHANGELOG.md (committed artifact) records the biological-control remediation wave that wired suppression into settlement and refreshed provider schemas. [committed-artifact]

## Source-defined constants consumed

- efficacy 0.35, costCentsPerAcre 1800, persistenceDays 30, target soybean_aphid.
- MAX_BENEFICIAL_RELEASES_PER_FIELD = 6, MIN_SUPPRESSION = 0.4, floor = max(0.4, 1 - efficacy) = 0.65 for lady beetle.
- Cap counts active releases only; `uniqueBeneficialReleaseId` is global across fields.

## Trace completeness checklist

- [x] registry entry / phase / domain / provider visibility / generated schema
- [x] handler → engine mutation → agronomy settlement → observation → ledger → invariants
- [x] success and rejection paths; profile-derived economics; units; expiry and cap
- [x] second-season reasoning (source-only)
- [ ] fixed-seed 365-day runtime harvest run — **not re-probed** (no authorization)

## Verdict

Technical: Partial — B-F1, B-F2, B-F3, B-F4 remain; the live suppression seam itself is functional.
Economics: not verifiable from source alone; per-acre cost is source-derived, yield/grade benefit was not exercised at runtime.
