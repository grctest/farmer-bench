# Stage 3 — Lameness pressure (weather–fly–lameness)

## Intent

`lat.md/environmental-systems.md` (worker safety / footbath) and `lat.md/nutrient-herd-detail.md` intend that wet months drive footbath rotation and lameness, and that hygiene upkeep limits the penalty.

## Verified implementation

- `programmePenalties` has a live wet-month term: `if (input.wetMonth && ruminant)` with `wetMonth = weather.precipMm > 3` (`livestock-husbandry.ts:409,434,822`), adding +0.25 health penalty when the footbath rotation is stale (`:827-835`). `source-verified`.
- `footbathOrdinalFor` (`:118`) resolves a resettable footbath stamp; `recordFootbath` (`:141-148`) writes it. `source-verified`.

## Verdict

**Partial.** Two gaps:

- **F3 (MEDIUM):** the lameness term reads only the footbath rotation stamp. It does **not** read barn hygiene from `checkBarnHygiene` (`engine/predation.ts:554-589`), which feeds only `predationIntroductionMultiplier` (disease) at `livestock-tick.ts:906`. Hygiene upkeep cannot reduce lameness. `source-verified`.
- **F4 (MEDIUM):** no wet-month/lameness band is surfaced in observation (see stage 1). `source-verified`.

## Fix

Include a bounded hygiene factor from `beddingConditionPct` in the wet-month footbath term, and publish `lamenessRiskBand` / `footbathDue` in the herd view. Document disease-only hygiene in `lat.md/community-welfare.md#Housing and pasture` if the no-fix policy is preferred.
