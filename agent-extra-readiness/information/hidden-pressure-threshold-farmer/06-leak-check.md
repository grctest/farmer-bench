# 06 — Leak check

**Intent.** `lat.md/precision-agronomy.md#Vertebrate pests:47` and the prompt require that `get_wildlife_status`, `get_scouting_history`, alerts and notices show only noisy sightings and the treatment recommendation — never the raw `wildlife` draw.

**Paths traced.**

- `src/farmbench/tools/registry/wildlife.ts#scout_wildlife:94` returns `data.values` from `wildlifeObservation`; `get_wildlife_status:154-167` returns `observedWildlifePressure(field)` and `wildlife?.observations.at(-1)?.values` — both derived from stored noisy records. Neither calls `wildlifePressure`.
- `src/farmbench/engine/wildlife.ts#wildlifeAlerts:454-499` reads `observedWildlifePressure` (noisy) and `observation.values` (noisy); its messages contain only a rounded noisy percentage and species. `observe.ts:940` spreads those alerts into `buildObservation`.
- `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint:322-335` also reads observed pressure, not the hidden draw.
- `get_scouting_history` (`registry/info-economy.ts:632-685`) reads `info.scoutingHistory`, populated by `scout_field_visit` via `toScoutingObservationState` (`info-records.ts:69-79`), whose pressure comes from already-noisy `record.observation.values`. It never reads the `wildlife` stream. The crop-pest `field.scoutingHistory` entry written by `scout_field` contains the *agronomy pest* pressure (field-work.ts:603-610) and the treatment record, but that seam is not what `get_scouting_history` publishes.

**Observed (`probe-main.ts`, seed 1 day 97).** Hidden `{deer 0.34, goose 0.14, crow 0.07, vole 0.02}`; `scoutToolValues` and `statusLastObservation` both `{deer 0.23, goose 0.27, crow 0.23, vole 0.26}`; `anyToolEqualsHidden: false` (this flag is meaningful now that pressure is nonzero, unlike the bare-field degenerate case). No tool response or alert contained 0.34/0.14/0.07/0.02 as a pressure.

**Verdict.** Works — no raw hidden draw is published by any tool, alert or notice path examined.

**Residual privacy caveats (not raw-draw leaks).** (a) `scout_wildlife` accepts a caller-set `noiseMultiplier`, so the agent can tighten the estimate toward truth for free (F4); (b) `wildlifeObservation:194-196` skips noise entirely when all hidden pressures are zero, making an all-zero sighting exact evidence of no pressure (F6); (c) `get_wildlife_status` publishes a stale observation as current (F5). These weaken the "noisy and private" guarantee without exposing the draw itself.

**Fix.** Apply F4, F5 and F6; no leak-specific change is needed.
