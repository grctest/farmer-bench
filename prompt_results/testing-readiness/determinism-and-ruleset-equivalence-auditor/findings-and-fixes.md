# Findings and fixes - determinism and ruleset-equivalence auditor

## 1. LOW - Version constants in the docs are stale

- Evidence: `src/farmbench/version.ts` holds `VERSION = '0.1.1'` and `ENGINE_VERSION = '0.1.1'` (SCHEMA_VERSION 1), while `lat.md/public-api.md#Versioning` states both are `0.1.0`.
- Impact: provenance documentation misstates the engine build identity readers compare against `engineBuildHash`.
- Fix: update `lat.md/public-api.md#Versioning` to 0.1.1 (or make the doc derive the value at build time).

## 2. LOW - Operator telemetry sorts locks with `localeCompare`

- Evidence: `src/farmbench/runner/dispatcher.ts:640`.
- Impact: no state/hash effect (telemetry is excluded), but the printed order can vary by host locale, which is exactly what `compareCodeUnits` exists to prevent on every other ordered surface.
- Fix: use `compareCodeUnits` for `phaseLocks` ordering.

## 3. INFO - Session entry stamps `marketRhythm` and changes state identity

- Evidence: `src/farmbench/runner/dispatcher.ts#createSession` adds `marketRhythm: { appliedReports: [] }` to a fresh copy of the opening state when absent; `marketRhythmEnabledBy` records `preexisting` or `createSession`. Documented in `lat.md/design-decisions.md#Immutable state`.
- Impact: a raw `createRun` replay and a session-driven replay of the same seed/calls do not share one state hash. This is intentional and disclosed, but an auditor must not compare them as identical.
- Fix: none; keep the metadata disclosure, and state the rule in the determinism docs (it is already noted).

## 4. INFO - Base weather repeats each crop year

- Evidence: `src/farmbench/engine/weather.ts#dailyWeather` draws by day only; no year coordinate (see prompt 05 findings).
- Impact: cross-year weather identity for a seed except for regime shifts; matters to multi-year comparability, not to within-year determinism.

## 5. INFO - Golden canary is 24 ticks

- Evidence: `lat.md/testing.md#Golden runs`; full-year shards were removed for runtime cost.
- Impact: early-run drift is pinned; later drift relies on nightly/property/reference checks.

## Checks that held (runtime-probed where marked)

- Stream isolation and stateless reproducibility (probed).
- Canonical hash is key-order and locale independent (probed under C and tr_TR).
- Exact money allocation and ties-to-even rounding (probed).
- Code-unit ordering is locale independent (probed).
- One ruleset; config always stamped; legacy records remain physics-identical.
- System set/order is asserted before every tick.
- Season seed sets are committed and cannot be reseeded/reordered.
- Metamorphic coverage fails closed; nightly artifact is hash-addressed; V1/V3 require independent verifiers.
