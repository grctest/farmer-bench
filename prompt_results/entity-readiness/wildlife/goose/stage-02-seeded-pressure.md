# Stage 2 — Seeded seasonal pressure

**Verdict: fully functional** (pressure itself is seeded/reproducible; its *publication window* is defective — see WLD-G4).

Evidence basis: **source-verified**. Persona seed `farmbench-audit-goose-1`; no runtime draw re-probed.

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Public tool/action | `scout_wildlife` (returns noisy per-species estimate), `get_wildlife_status`, `get_observation` | source-verified |
| Registration / availability | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` orders 91.1/91.3; phases `M/A/E` and `'*'`; no `available`/`prerequisite` gate | source-verified |
| Engine draw | `src/farmbench/engine/wildlife.ts#wildlifePressure` (202–229): `phase = rngPhaseCoordinate(clock.yearIndex,'wildlife','field',field.id)`; for host crops only, `raw = uniform(seed,'wildlife',clock.day,phase,index)`; `seasonal = max(0, 1 − |day−peakDay|/spreadDays)`; `values[id] = round(raw*seasonal*100)/100` | source-verified |
| Stream | `src/farmbench/core/rng.ts#RNG_STREAMS` includes `'wildlife'` (73); `#uniform(seed,stream,day,phase,index)` (99–107); `#rngPhaseCoordinate` (110–123) | source-verified |
| Goose specifics | `peakDay 120`, `spreadDays 90` ⇒ seasonal band `max(0,1−|day−120|/90)`, positive days 31–209, peak 1.0 at day 120; zero for non-host crops (`field.cropStand?.cropId ?? 'fallow'`) | source-verified |
| No baseline | Code comment and math: no `0.25` baseline term; a non-season species is genuinely zero outside its band (lines 223–225) | source-verified |
| Seam / state | Pressure is *hidden*: not persisted on the field; recomputed from seed/clock/field each call | source-verified |
| Scheduler / Night | Called from `wildlifeFieldFactor` in the agronomy tick (`src/farmbench/engine/agronomy.ts:1742`) with `context.completedClock` and run seed | source-verified |
| Observation noise | `#wildlifeObservation` (232–269): noise on `'wildlife'` stream, `phase='scout'`, multiplier clamped 0.5–2, per-species clamped 0..1, all-zero draw stays exactly zero | source-verified |
| Ledger / NAV | None (pure seeded read) | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Single seeded helper; one `wildlife` stream entry | source-verified | pass |
| Reachable | Deterministic from seed/clock/field; no caller-supplied pressure | source-verified | pass |
| Executed | Called by damage and observation paths | source-verified | pass |
| Effective | Matches prompt contract: seeded uniform × triangular band, 2 dp, no baseline | source-verified | pass |
| Observable/recoverable | Noisy sighting path; all-zero shortcut prevents invented animals | source-verified | pass |
| Settled/durable | Deterministic replay from seed; yearIndex in phase coordinate | source-verified | pass |
| Repeatable/economical | Re-derivable for any fixed seed (not executed here) | source-verified | pass |

## Defect in this stage

**WLD-G4 (High)** — the triangular band (days 31–209) extends 59 days past goose's vulnerable window (0–150). Days 151–209 publish positive goose pressure with zero possible damage. The pressure *math* is correct; the *window pairing* is not. Fix and regressions in `findings-and-fixes.md`.
