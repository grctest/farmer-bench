# Verification — `vole` vertebrate pressure

## Analysis frame recorded

| Item | Value |
| --- | --- |
| Seed | `farmbench` (tool fallback seed); source arithmetic is seed-independent because `uniform` draws in `[0,1)`. |
| Ruleset | Standard, no `strict` policy and no `field.wildlife.strictDamageGate`; default `CROP_STRESS_WEIGHTS`. |
| Opening scenario | One planted host field (alfalfa/corn/soybean, e.g. 40 acres), days 1–149 of yearIndex 0, adequate cash/owner hours, no initial wildlife seam. |
| Horizon | 365 days (yearIndex 0); second season reasoned about statically only. |
| Runtime | Not re-probed. No `bun test`, no test harness, no CI check, no dispatcher fixed-seed probe, no live model/provider call. |

## Checked (source-verified)

- Design docs: all focused `lat.md` documents named in the prompt
  (`precision-agronomy.md`, `crops.md`, `weather.md`, `enterprise-economics.md`,
  `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
  `tools.md`) plus root `README.md` and `CHANGELOG.md`. The `lat.md` implementation
  map was treated as current; `plans/` and `deferred/` were not consulted.
- `wildlife.ts`: `WILDLIFE_PROFILES.vole` (peak 30 / spread 120 / window 0–365 /
  0.05), `WILDLIFE_CONTROLS.rodent_control`, all five caps, `wildlifePressure`,
  `wildlifeObservation`, `controlEfficacy`, `economicThresholdForSpecies`,
  `wildlifeTreatmentDecision`, `wildlifeDamageRemainingForSpecies`,
  `wildlifeVulnerableOnDay`, `wildlifeFieldFactor`, `freshWildlifeObservation`,
  `observedWildlifePressureStatus`, `wildlifeObservationConfidencePct`,
  `wildlifeCropDamageComplaint`, `installWildlifeControl`,
  `recordWildlifeObservation`, `wildlifeAlerts`.
- Call chain: `TOOL_REGISTRY` imports/spreads `wildlifeToolEntries` once
  (`tools/registry.ts` lines 106, 155); `provider schema` via
  `schemaWithExtraArgs`/`fallbackArgKeysFor`; alias mirroring via
  `TOOL_ARG_ALIASES`/`normalizeToolArgKeys`; `invokeTool` dispatcher guards described
  in `lat.md/tools.md`; three single-phase-gated handlers in
  `tools/registry/wildlife.ts`.
- Engine consumers: `agronomy.ts#fieldPestQuality` (wildlifeFactor default 1, `[0,1]`
  validation, `withWildlife` in both branches), the per-tick call at
  `agronomy.ts#1742`, `advanceFieldCrop` (`crop-completion.ts#1848`),
  `phenology.ts#dailyQualityProduct`/`seasonQualityIndex`/`CROP_STRESS_WEIGHTS`,
  `systems.ts#createStandardSystems` (agronomy is a standard tick system).
- Settlement/invariants: `pests.ts#economicThresholdPressure`, ledger post in
  `installWildlifeControl`, `observe.ts#buildObservation` top-level `wildlife`
  catalogue and `FieldObservation.wildlifeObservation` advisory projection,
  `invariants.ts#assertStateInvariants` → `invariants-extra.ts` wildlife checks,
  `core/rng.ts` `wildlife` stream and `uniform`/`rngPhaseCoordinate`.
- Cap consistency: `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, per-species band sum 0.185,
  `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000`, `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`,
  `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`.
- Owner-hour comparison: `info-economy.ts#scout_field` (owner-hours gate) versus
  `registry/wildlife.ts#scout_wildlife` (no owner-hours gate).
- Prior report folder read as historical lead only; its resolved sibling ids verified
  against current source (see findings-and-fixes.md "Resolved since prior audit").

## Not checked / not verified

- No test or harness executed; no dispatcher probe; no seeded 365-day run; no live
  model/provider. Runtime behavior is **not re-probed** and cannot be claimed.
- Entity profitability: not demonstrated by any paired careful-vs-control artifact;
  economic conclusion is **Not verifiable** (WLD-VOL-03).
- Exact magnitude of damage saved on a host lot, NAV delta, and executed year-boundary
  repeatability are source-plausible but unproven at runtime.
- No committed artifact in `docs/reference/` was regenerated or re-derived in this
  pass; committed figures remain dated evidence, not proof of today's runtime.

## Evidence-class ledger

| Class | Used for |
| --- | --- |
| source-verified | All stage matrices, all five findings, all fixes and regression scenarios, wiring and invariants. |
| committed-artifact | `lat.md` design-doc intent (verified against source where it makes a testable claim), e.g. `COMMUNITY_COMPLAINT_KINDS` including `crop_damage`, harvest quality reading persisted `cumulativeQuality`. |
| runtime-probed | None — skipped per operator instruction. |
| historical | Prior report in the target folder; used only to preserve/invalidate finding ids and to verify the "resolved since prior audit" list. |
