# Findings and fixes (severity-ranked)

Seed: `1` (fixed). Evidence classes:
- `source-verified` — read from current `src/` and `lat.md` on 2026-12-29.
- `dispatcher-probed` — fixed-seed `--seed 1` run through
  `createSession` / `invokeTool`; script + output in `probes/`.
- `engine-probed` — direct engine calls with seed-1 state.

| Rank | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | High | `get_wildlife_status` builds recommendations from the raw hidden `wildlifePressure` draw when the sighting is stale | `probe-04` + `tools/registry/wildlife.ts:204-208` |
| F-02 | High | `install_wildlife_control` payback gate falls back to the raw hidden draw with no fresh sighting → threshold oracle | `probe-04`, `probe-05`, `probe-08` + `engine/wildlife.ts:782-793` |
| F-03 | Medium | Hidden-truth damage factor published on stale reads (`fieldDamageFactor` / `fieldFactor`) | `probe-07` + `tools/registry/wildlife.ts:219`, `engine/observe-alerts.ts:4586` |
| F-04 | Medium | `get_scouting_history` never returns wildlife sightings (they live on `field.wildlife.observations`) | `probe-07` + `tools/registry/info-economy.ts:873` |
| F-05 | Low | `scout_wildlife` charges cash but no owner hours; silently ignores `noiseMultiplier` | `probe-03` + `tools/registry/wildlife.ts:60-115` |
| F-06 | Low | The economic threshold also acts as a hard damage floor (step at 0.1316): sub-threshold hidden pressure yields zero settlement damage | `probe-05` + `engine/wildlife.ts:613-614` |
| F-07 | Low | `advisoryOnly` install on an unscouted field creates the wildlife seam (activates hidden damage); `activationNotice` is shown only after the seam exists | `probe-08` + `engine/wildlife.ts:820-826`, `tools/registry/wildlife.ts:221-226` |

---

## F-01 — `get_wildlife_status` leaks the hidden draw when the sighting is stale (High)

**What happens.** After a sighting is older than 30 days the same response
reports `observedPressure: null`, `staleObservation: true` and
`lastObservation: null` but still emits `recommendations` computed from the raw
`wildlifePressure(seed, state.clock, field)` draw. The published
`netBenefitCentsPerAcre` is a linear function of the hidden per-species pressure
and exactly invertible; `treat` gives exact threshold comparisons.

**Live-caller chain.** `get_wildlife_status` handler
(`src/farmbench/tools/registry/wildlife.ts:183`) →
`decisionValues` fallback at `:204-208` (`wildlifePressure`,
`src/farmbench/engine/wildlife.ts:239`) → `wildlifeTreatmentDecision`
(`engine/wildlife.ts:434`) → `recommendations` at `:226-247`.

**Seed-1 proof (`probes/probe-04-leak-stale.seed1.out`).** Sighting on day 110,
read at day 145: hidden truth `{deer 0.32, goose 0.43, crow 0.21, vole 0.01}`;
`rodent_control` is published `treat: false`, net 2,320¢/ac (which inverts to
hidden vole `0.01`) while the stale sighting (`vole 0.2`) would yield
`treat: true`, net 9,760¢/ac. `deer_fence` net is 8,840¢/ac (hidden), not
−988¢/ac (stale).

**Fix.**
```ts
const decisionValues = observation?.values;               // never wildlifePressure
// when observation === undefined, omit recommendations and add:
// staleRecommendations: { reason: 'stale-sighting', enablingTool: 'scout_wildlife' }
```
Add a regression test: age a sighting 31 days, assert `recommendations` is
absent (or matches the stale values only) and that no response field depends on
`wildlifePressure`.

---

## F-02 — `install_wildlife_control` uses hidden truth for payback enforcement (High)

**What happens.** `installWildlifeControl` computes `observations` from
`freshWildlifeObservation(...)?.values`, and when that is undefined but the
seam exists it calls `wildlifePressure(...)`. The public tool passes
`requireEconomicPayback: input['advisoryOnly'] !== true`
(`tools/registry/wildlife.ts:160`), so the code returned (`OK` vs
`BELOW_ECONOMIC_THRESHOLD`) is a threshold oracle over the hidden draw even
without `advisoryOnly`.

**Live-caller chain.** `install_wildlife_control`
(`tools/registry/wildlife.ts:134`) → `installWildlifeControl`
(`engine/wildlife.ts:752`) → fallback at `:782-793` → `wildlifeTreatmentDecision`
(`:434`) → `if (options.requireEconomicPayback === true && !decision.treat)`
(`:794-796`).

**Seed-1 proof.** `probe-05`: seam with `observations: []` at day 110 returns
`BELOW_ECONOMIC_THRESHOLD` from hidden goose 0.22 < 0.27. `probe-04`: stale seam
`advisoryOnly` install returns `economicPayback: true` from hidden goose 0.43.
`probe-08`: unscouted `advisoryOnly` install returns `economicPayback: false`.

**Fix.**
```ts
const fresh = freshWildlifeObservation(field, clock);
if (options.requireEconomicPayback === true && fresh === undefined) {
  return { ok: false, code: 'SCOUT_REQUIRED' };   // or a dedicated code
}
const observations = fresh?.values;               // no wildlifePressure fallback
```
For `advisoryOnly` with no sighting, return `economicPayback: null` and
`economicPaybackAdvisoryOnly: true` instead of a hidden-truth boolean.

---

## F-03 — Hidden-truth damage factor is published while the sighting is stale (Medium)

**What happens.** `get_wildlife_status` publishes
`fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)`
(`tools/registry/wildlife.ts:219`) and the observation tail publishes
`wildlifeObservation.fieldFactor` (`engine/observe-alerts.ts:4586`) whenever
`field.wildlife` exists. Both are noiseless functions of the hidden pressure
(`engine/wildlife.ts:595`). With the published `WILDLIFE_PROFILES`
(`damagePerAnimalDay`, windows, `economicThresholdForSpecies`) an agent can
approximate the hidden pressure.

**Seed-1 proof.** `probe-07`: stale day-145 read shows every species pressure
`null` but `fieldFactor: 0.973`; hidden truth is
`{deer 0.32, goose 0.43, crow 0.21, vole 0.01}` → `0.32×0.045 + 0.43×0.03 =
0.0273` → factor `0.973`.

**Fix.** Keep the damage factor out of stale/noisy advisory reads: return
`fieldDamageFactor: null` when `freshWildlifeObservation` is undefined (or
bucket it to 2 decimals and label `stale: true`). If the product needs a damage
readout, expose it only via a paid fresh scouting action.

---

## F-04 — `get_scouting_history` never lists wildlife sightings (Medium)

**What happens.** The tool reads `extendedSystems.information.scoutingHistory`
and `field.scoutingHistory` only (`tools/registry/info-economy.ts:873-903`).
`scout_wildlife` writes to `field.wildlife.observations`
(`engine/wildlife.ts:862`). The prompt expects the history tool to show the
noisy sightings and recommendation, but after a wildlife scout the response has
`fields[].records: []` and `fieldObservations[].records: []`
(`probe-07: containsWildlifeValues: false`).

**Fix.** In the `get_scouting_history` handler add per-field
```ts
wildlife: {
  observations: field.wildlife?.observations ?? [],
  controls: field.wildlife?.controls ?? [],
}
```
or document that wildlife sightings are only visible through
`get_wildlife_status`. Add a regression test after `scout_wildlife`.

---

## F-05 — `scout_wildlife` charges no owner hours and ignores `noiseMultiplier` (Low)

**What happens.** `scout_wildlife` only calls `scoutingCostCents(field.acres)`
and posts cash; it never calls `ownerHoursError` or `addOwnerHours`, unlike
`scout_field_visit` (`info-economy.ts:744-755`). The prompt/`lat.md` scouting
contract states visits charge cash and consume owner hours. `probe-03` shows
`costCents: 2500` with no owner-hours change. The tool accepts but ignores a
caller `noiseMultiplier` (returns `ignoredArgs: ['noiseMultiplier']`).

**Fix.** In the `scout_wildlife` handler add, after the funds check:
```ts
const ownerHours = scoutingOwnerHours(field.acres);
const hoursError = ownerHoursError(state, ownerHours);
if (hoursError !== null) return { state, code: hoursError.code, data: hoursError.data };
```
and persist `addOwnerHours` on the returned state. Extend the
`scout_wildlife` description to state that noise is engine-controlled.

---

## F-06 — Economic threshold doubles as a hard damage floor (Low)

**What happens.** `wildlifeFieldFactor` (`engine/wildlife.ts:613-614`) skips a
species whenever `speciesPressure < economicThresholdForSpecies(id)`. Damage is
therefore a step function: below 0.1316 the contribution is 0, above it is
`pressure × damagePerAnimalDay`. `probe-05` day 300: hidden deer 0.13 (below
0.1316) → factor exactly 1 despite the seam. An agent sees a live hidden draw
strongly enough to appear in the scout noise (e.g. 0.15) yet with no settlement
effect.

**Fix.** Either document the floor on the settlement contract (and surface it
in `get_wildlife_status.species[].threshold`), or make the damage contribution
continuous (`max(0, pressure - threshold) × damagePerAnimalDay`) so sub-
threshold pressure is not silently erased. Add a seed-1 fixture at exactly the
threshold boundary.

---

## F-07 — `advisoryOnly` install activates the damage seam; activation notice comes too late (Low)

**What happens.** `installWildlifeControl` always writes
`wildlife: { controls, observations: field.wildlife?.observations ?? [] }`
(`engine/wildlife.ts:820-826`), so an `advisoryOnly: true` install on an
unscouted field creates the seam and activates hidden-pressure damage with zero
observations. `probe-08`: day 120 `advisoryOnly` install returns `OK`,
`observationsCount: 0`, `seamActive: true`, `fieldDamageFactor: 0.975` (was 1).
Separately, `get_wildlife_status` only includes `activationNotice` when
`field.wildlife !== undefined` (`tools/registry/wildlife.ts:221-226`), so the
warning is invisible to the agent at the moment it decides to scout.

**Fix.** Leave an absent seam absent for advisory-only installs:
```ts
...(field.wildlife === undefined && !options.requireEconomicPayback
  ? {}
  : { wildlife: { controls: [...controls, control], observations: field.wildlife?.observations ?? [] } })
```
(or simply do not create `wildlife` if `observations` is empty). Move
`activationNotice` into the `field.wildlife === undefined` branch of
`get_wildlife_status`.

---

## Regression scenarios (source tests)

For each fix add a positive and a negative scenario in
`tests/unit/engine/wildlife.test.ts`:

- **F-01/F-02 (positive):** stale sighting → no recommendations, no payback
  boolean derived from hidden truth; fresh sighting → recommendations present.
- **F-01/F-02 (negative):** fresh sighting input still reproduces the exact
  recommendation numeric values from the observed values (not hidden).
- **F-03:** stale status/observation returns `null` damage factor
  (or matches the hidden-independent contract).
- **F-04:** `get_scouting_history` after `scout_wildlife` contains the last
  noisy values and no hidden truth.
- **F-06:** boundary fixture at threshold ± 0.005.

---

# Implementation status (2026-12-30)

All seven findings are implemented and verified. No finding remains open or
deferred.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts` (`get_wildlife_status`) | `tests/unit/engine/wildlife.test.ts` → "stale sightings omit recommendations and hide the damage factor", "fresh recommendations come from the noisy sighting, not hidden truth"; `probes/probe-09-impl-verification.seed1.ts` (`f01_staleStatus.recommendationsPresent: false`) |
| F-02 | High | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`installWildlifeControl`, `WildlifeInstallOptions`); `src/farmbench/tools/registry/wildlife.ts` (`install_wildlife_control` handler) | `tests/unit/engine/wildlife.test.ts` → "install payback enforcement requires a fresh sighting"; `probes/probe-09` (`unscoutedCode`/`staleCode` = `SCOUT_REQUIRED`) |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts` (`fieldDamageFactor`), `src/farmbench/engine/observe-alerts.ts` (`fieldFactor`), `src/farmbench/engine/observe.ts` (wildlife readout type) | `tests/unit/engine/wildlife.test.ts` → "stale sightings omit recommendations and hide the damage factor"; `probes/probe-09` (`fieldDamageFactor: null`); re-run of `probe-07` shows `stale.fieldFactor: null` |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-economy.ts` (`get_scouting_history`) | `tests/unit/engine/wildlife.test.ts` → "scouting history includes wildlife sightings and controls"; `probes/probe-09` (`observationsCount: 1`) |
| F-05 | Low | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts` (`scout_wildlife`) | `tests/unit/engine/wildlife.test.ts` → "scout_wildlife charges owner hours and labels engine-controlled noise"; `probes/probe-09` (`ownerHours: 0.75`, `workedDelta: 0.75`) |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`wildlifeFieldFactor`); `lat.md/precision-agronomy.md` | `tests/unit/engine/wildlife.test.ts` → "sub-threshold pressure still settles proportional damage"; `probes/probe-09` (`deerDay300: 0.13 < 0.1316`, `engineFactor: 0.994`) |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`wildlifeFieldFactor`, `recordWildlifeObservation`), `src/farmbench/tools/registry/wildlife.ts` (`get_wildlife_status` `damageModelActive` + `activationNotice`) | `tests/unit/engine/wildlife.test.ts` → "an advisory install on an unscouted field does not activate damage"; `probes/probe-09` (`damageModelActiveAfter: false`, `engineFactorAfter: 1`) |

## Details and intentional behavior changes

- **F-01.** `get_wildlife_status` now derives `recommendations` and per-control
  payback numbers only from `freshWildlifeObservation`. When no fresh sighting
  exists the response omits `recommendations` and includes
  `staleRecommendations: { reason: 'stale-sighting' | 'no-sighting', enablingTool:
  'scout_wildlife' }`. The hidden `wildlifePressure` import is gone from the
  registry.
- **F-02.** `installWildlifeControl` no longer falls back to
  `wildlifePressure`. With `requireEconomicPayback` and no fresh sighting it
  returns `{ ok: false, code: 'SCOUT_REQUIRED' }`. An advisory-only install
  without a fresh sighting succeeds, reports `economicPayback: null`,
  `sightingRequired: true`, `enablingTool: 'scout_wildlife'`, and omits the
  pressure-derived benefit numbers. The unused `seed` option was removed from
  `WildlifeInstallOptions` and its public-tool wiring.
- **F-03.** `fieldDamageFactor` (status) and `wildlifeObservation.fieldFactor`
  (observation tail) are `null` whenever the sighting is stale or absent. The
  settlement path (`wildlifeFieldFactor` reached from `agronomy.ts`) still uses
  the hidden pressure once scouting has activated the field; only the
  agent-facing readout is gated.
- **F-04.** `get_scouting_history` adds a top-level `wildlife` array with
  `{ fieldId, observations, controls }` for every requested field, and includes
  wildlife-only fields in the default field list. Scratch/paid field-walk records
  are unchanged.
- **F-05.** `scout_wildlife` now checks the owner-hour budget
  (`NO_OPERATOR`), consumes `scoutingOwnerHours(field.acres)`, and returns
  `ownerHours` in its payload. `noiseMultiplier` remains engine-controlled and
  is reported as `ignoredArgs: ['noiseMultiplier']`; the tool description says
  so.
- **F-06.** `wildlifeFieldFactor` applies damage proportional to hidden pressure
  with no economic-threshold floor, so sub-threshold pressure still settles crop
  loss. `economicThresholdPressure` remains the treatment break-even only.
  This changes settled factors where a species was below its threshold (for
  example seed-1 day-110 corn 0.973 → 0.971; day-300 deer 0.13 now 0.994 instead
  of 1).
- **F-07.** Scouting (a recorded sighting) is the sole damage activation:
  `wildlifeFieldFactor` returns 1 while the seam has zero observations, so an
  advisory-only install on an unscouted field records the paid control without
  activating hidden damage. `get_wildlife_status` now exposes
  `damageModelActive` and shows `activationNotice` until scouting activates
  damage (previously only after the seam existed). The seam itself is still
  created so the purchased control is not lost.
