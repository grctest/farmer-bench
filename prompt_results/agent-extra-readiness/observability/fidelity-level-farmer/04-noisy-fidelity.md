# 04 — Noisy fidelity

## Question

Confirm noise perturbs values only, not state, ids or counts.

## Verdict

**Partial.** The main observation applies the documented value-only noise and preserves ids/counts, but the noisy level can be bypassed by reading `get_fields`, which returns unperturbed soil water under a different key name (F-03).

## Source check (`source-verified`)

`src/farmbench/runner/observability.ts#applyObservability` for `noisy`:

- `transformFields`: soil water ±8 % (one shared factor per field, applied to matching zone copies), GDD ±3 %, soil temperature ±1 °C.
- `transformHerds`: health ±3 points, feed reserve ±5 %; `herd.detail` copies the perturbed values.
- `ambiguousAlerts`: 50 % chance to add one non-persisted `observability:ambiguous-alert` when the seed draw is low.
- It copies `...observation`, so ids, counts and state are untouched.
- `lat.md/providers.md#Fidelity and perturbation` documents these exact bands.

`src/farmbench/runner/observability.ts#applyAgentObservability` for `noisy`:

- Recursively scales numbers only when the object key is in `NOISY_NUMERIC_KEYS` (or when `noisyScalars` is true; `dispatcher-transcript.ts` does not pass `noisyScalars`).
- `NOISY_NUMERIC_KEYS` contains camelCase names (`soilWaterMm`, `gddAccrued`, `healthPct`, `feedReserveKg`, `waterReserveL`) but not `waterMm`, `soil_water_mm` or similar snake/lower-case keys.

## Runtime probe (`runtime-probed`, seed 1, day 1)

- `get_observation` noisy: `fields[0].soilWaterMm` moved `140 → 134.44` (±8 % band); field ids identical; `fields.length` and `herds.length` unchanged; alert count stayed 18 (the ambiguous-alert draw did not fire that day).
- `get_observation` noisy zone copies share the field water factor (covered by `tests/unit/runner/observability-zone-parity.test.ts`); herd `detail` mirrors perturbed health/feed.
- **Bypass:** in the same noisy session:
  - `get_fields` → `items[0].soil.waterMm = 140`, `items[0].zoneSoils["Z-01"].waterMm = 140` (raw);
  - `get_observation` → `fields[0].soilWaterMm = 134.44`;
  - `get_field_status` → `fields[0].soilWaterMm = 147.75` (a different ±8 % draw because the noise key includes the path).
- A seed-3 style missing comparison is covered in [06-missing-fidelity.md](06-missing-fidelity.md).

## What works

- Ids, counts and state are preserved under noisy.
- The main observation applies each published band and keeps zone copies and herd detail consistent with their parent.
- The ambiguous alert is labelled and does not replace real alerts.

## What is broken or missing

- **F-03 (High):** `get_fields` reveals raw soil water under `soil.waterMm` / `zoneSoils.*.waterMm` because those keys are not in `NOISY_NUMERIC_KEYS`; the agent can bypass the noisy fidelity on a decision-critical value.
- The same quantity can read differently across surfaces (`134.44` via `get_observation` vs `147.75` via `get_field_status`) because the noise draw is keyed by the full projection path rather than by `(fieldId, quantity)`; a value-only perturbation should be consistent per record, or at least documented.

## Fixes

1. Normalize quantity keys before scaling (alias `waterMm`/`soil_water_mm` → `soilWaterMm`; align `gdd`/`gddAccrued`; snake_case variants of every key in `NOISY_NUMERIC_KEYS`).
2. Prefer a record-keyed draw (`seed:level:fieldId:quantity`) so the same field quantity has one perturbed value across `get_observation`, `get_field_status`, `get_fields` and zone copies.
3. Add a read-surface parity test that fails if any read tool returns the raw value for a noisy-covered quantity.
