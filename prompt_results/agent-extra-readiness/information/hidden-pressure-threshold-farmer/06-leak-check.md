# Stage 6 — Leak check

## Contract from the docs

- `lat.md/precision-agronomy.md#Vertebrate pests`: hidden truth "never publish
  hidden truth"; "a stale sighting reports null pressure rather than stale
  numbers"; the observation tail publishes the noisy estimate with age and
  stale flag as an advisory projection (`settlementInput: false`).
- `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`:
  `wildlifeObservation` "adds bounded agent-facing noise that never publishes
  the hidden draw".

## What works

- Alerts are derived only from a **fresh** observation:
  `wildlifeAlerts` (`src/farmbench/engine/wildlife.ts:920`) calls
  `freshWildlifeObservation`; after ageing the sighting 35 days,
  `get_observation().alerts` contains no `wildlife:` alerts
  (`probes/probe-07-observation-surface.seed1.out`: `wildlifeAlertIds: []`).
- A stale sighting correctly nulls the pressure on both surfaces: status
  `observedPressure: null, staleObservation: true` (probe-04) and the
  observation tail `pressure: null` for the field and every species (probe-07).
- The scout response (`scout_wildlife`) and `get_wildlife_status` with a fresh
  sighting publish only the noisy values (probe-02/03).

## What is broken: the raw hidden draw escapes

### F-01 (High) — `get_wildlife_status` recommendations use `wildlifePressure`

`src/farmbench/tools/registry/wildlife.ts:204-208`:

```ts
const observation = freshWildlifeObservation(field, state.clock);
const decisionValues =
  observation?.values ??
  (field.wildlife === undefined
    ? undefined
    : wildlifePressure(seed, state.clock, field));
```

Once the sighting is older than `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (30), the
`field.wildlife` seam still exists, so `decisionValues` becomes the **raw
hidden day-of draw** and the `recommendations` block (`:226-247`) is computed
from it — even though the same response reports `observedPressure: null` and
`staleObservation: true`.

`probes/probe-04-leak-stale.seed1.out` (day 110 sighting, read at day 145):

| control | stale-sighting decision | published decision (hidden day 145) |
|---|---|---|
| `rodent_control` | `treat: true`, net 9,760¢/ac | `treat: false`, net 2,320¢/ac |
| `deer_fence` | `treat: false`, net −988¢/ac | `treat: false`, net 8,840¢/ac |
| `bird_netting` | `treat: true`, net 9,200¢/ac | `treat: true`, net 9,200¢/ac |

The published `netBenefitCentsPerAcre` is a linear function of the hidden
per-species pressure and is exactly invertible for vole:
`(2320 + 1400) / (100000 × 0.05 × 120 × 0.62) = 0.01`, the hidden day-145 vole
draw. The `treat` booleans give exact threshold comparisons over the hidden
draw. This directly violates "noisy sightings only" and the stale-null
guarantee.

Fix: compute `decisionValues` from `observation?.values` only; when
`observation === undefined` return `recommendations: undefined` plus an explicit
`{ stale: true, enablingTool: 'scout_wildlife' }` hint. Add a test that ages a
sighting 31 days and asserts `recommendations` is absent or equal to the stale
reading, never the hidden draw.

### F-02 (High) — `install_wildlife_control` payback gate uses the same fallback

`src/farmbench/engine/wildlife.ts:782-793`:

```ts
const observations =
  freshWildlifeObservation(field, clock)?.values ??
  (field.wildlife === undefined
    ? undefined
    : wildlifePressure(options.seed ?? 'farmbench', clock, field));
```

With no fresh sighting the gate is enforced against the hidden draw. In
`probe-04`, an `advisoryOnly: true` install on the stale seam returned
`economicPayback: true` (hidden goose 0.43 ≥ 0.27). In `probe-05`, an enforced
install on a seam with no observations returned `BELOW_ECONOMIC_THRESHOLD`
computed from the hidden day-110 draw (goose 0.22 < 0.27). Because the public
tool passes `requireEconomicPayback = advisoryOnly !== true`
(`tools/registry/wildlife.ts:160`), the response itself is a threshold oracle
over the hidden draw even without `advisoryOnly`.

Fix: when `freshWildlifeObservation` is undefined, do not call
`wildlifePressure`. Return `{ ok: false, code: 'SCOUT_REQUIRED' }` (or for
`advisoryOnly`, record `economicPayback: null` / `unknown`). Enforcement must be
based on published evidence only.

### F-03 (Medium) — the hidden-truth damage factor is published when stale

`get_wildlife_status` publishes `fieldDamageFactor: wildlifeFieldFactor(...)`
(`tools/registry/wildlife.ts:219`) and the observation tail publishes
`wildlifeObservation.fieldFactor` (`src/farmbench/engine/observe-alerts.ts:4586`).
Both come from `wildlifeFieldFactor` (`engine/wildlife.ts:595`) which reads the
raw hidden pressure. `probe-07` shows a stale sighting returning
`fieldFactor: 0.973` while every species `pressure` is `null` and the hidden
day-145 truth is `{deer 0.32, goose 0.43, crow 0.21, vole 0.01}`; combined with
the published `damagePerAnimalDay` profiles an agent can solve for the hidden
pressure (for `deer 0.32 × 0.045` etc., the factor is a noiseless aggregate).
The same factor appears in `probe-08` (0.975) for an unscouted advisory seam.

This is a declared readout in the docs ("get_wildlife_status reports the
resulting damage factor"), so it is a design leak rather than an accidental bug,
but it contradicts "hidden pressure never leaves the engine". Fix: keep the
damage factor out of advisory reads / round and bucket it, or gate it on a fresh
sighting, and label the last known factor as an old reading.

### F-04 (Medium) — `get_scouting_history` never lists wildlife sightings

`get_scouting_history` (`src/farmbench/tools/registry/info-economy.ts:873`)
reads only `extendedSystems.information.scoutingHistory` and
`field.scoutingHistory`. Wildlife sightings are stored on
`field.wildlife.observations` (`engine/wildlife.ts:862`), so after a
`scout_wildlife` visit `probe-07` shows `paidRecords: 0`, `walkRecords: 0` and
no wildlife values in the payload. The prompt expects the history tool to show
the noisy sightings and recommendation; the agent must discover
`get_wildlife_status` or the observation tail instead.

Fix: add a `wildlife` block to `get_scouting_history` (e.g. per-field
`{ observations: field.wildlife?.observations, controls: ... }`) sourced from
`field.wildlife`, or document the omission explicitly.

## Not leaking

- `get_observation()` top-level `wildlife` catalogue (`engine/observe.ts:870`)
  is static profile data (ids, targets, costs, thresholds) — no hidden state.
- No notice/alert contains `wildlifePressure` output; alerts come from fresh
  noisy observations only.
- `get_wildlife_status` returns `fieldDamageFactor` and `lastObservation` only
  from the same noisy sources when fresh.
