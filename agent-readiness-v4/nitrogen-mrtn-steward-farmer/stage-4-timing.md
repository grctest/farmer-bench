# Stage 4 — Timing

Fall-anhydrous soil-temperature blocks, wet-spring retention and nitrate-credit decay must constrain decisions.

## Intended behavior

`lat.md/nutrient-herd-detail#Timing and retention` describes `fallAnhydrousAllowed`, `wetSpringRetention` and `nitrateCreditDecay` shaping when N can be applied and how much survives.

## What works now (source-verified)

- The helper functions remain defined: `fallAnhydrousAllowed`/`wetSpringRetention` (`src/farmbench/engine/nutrient-timing.ts`), `nitrateCreditDecay` (`:126`).
- Soil temperature/water are observable through `get_field_status` (`observability.ts:158-192`), so the agent can infer conditions manually.

## What is broken or missing now

- **NM-2:** none of the timing helpers is enforced at application; `fertilise_field` (`registry-work-orders.ts:424`) reads no soil-temperature/application-day/N-form/inhibitor gate, and no read tool wraps `fallNitrogenAssessment`.
- **NM-5 (partial):** `nitrateCreditDecay` still has no caller (grep-verified); the soil-test credit is still applied at sampling (`src/farmbench/tools/registry/field-work.ts:816-844`) before `soilTestResultAvailable` turns true, so decay is bypassed.

## Exact fixes

1. Add `get_fall_n_assessment`; reject fall anhydrous with `FALL_N_BLOCKED` when `fallAnhydrousAllowed` is false, and attach a `wet_spring_loss` warning below 0.9 retention.
2. Route live decay through `nitrateCreditDecay` and apply the credit only when the lab result first becomes available (idempotent by test id).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
