# field_rotation_history entity-readiness audit

- **Entity:** a field's `fieldHistory` and rotation memory (bounded last-four-season record, including per-zone histories) - durable state, not a purchasable parcel.
- **Prompt:** `prompts/plan-prompt/land-08-field-rotation-history.md`
- **Target:** `prompt_results/entity-readiness/land/field-rotation-history/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider. Runtime behaviour is **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** history is written at harvest, bounded to four seasons, mirrored per zone, merged to the field series, validated by invariants and consumed by rotation penalties and legume credits. Main gap: the consecutive-crop penalty is applied twice (two live rotation authorities), and three documented helpers are test-only.
- **Economic result:** Not established. No fixed-seed run; continuous-corn versus legume economics are not claimed.
- **Seed / ruleset / scenario / horizon:** none executed. Intended record: seed 1, `realism_v1`, opening scenario (two-strip zones), one field, 365 days. In `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog and discovery | Functional | durable keyed state, status exposes history |
| 2 | History write and bounding | Functional | harvest writes, 4-season cap, zone merge dedupes |
| 3 | Lease terms and renewal | Functional | notice 185, installments [1,215], 14-day renegotiation |
| 4 | Soil state and quality | Functional | 8,000¢/ac NAV bucket live |
| 5 | Field condition and trafficability | Functional | trafficability, water stress, runoff, microclimate |
| 6 | Crop history and rotation memory | Partially functional | penalties apply; double consecutive penalty (FH-01) |
| 7 | Spatial zones and per-zone truth | Functional | zone histories mirrored at harvest |
| 8 | Drainage and water interaction | Functional | tile curves, blowout/repair, Night effects |
| 9 | Rotation-aware planning | Functional (penalise, not refuse) | warning at planting, penalty at settlement |
| 10 | Observation and alerts | Functional | history/rotation readouts, deadlines |
| 11 | History durability and invariants | Functional | ordered, deduped, capped series |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

1. **FH-01 (Medium)** - The consecutive-crop penalty is applied twice: `refinedRotationQualityFactor` (0.03/season, 0.86 floor) and `zonedRotationPenaltyFactor` (0.04/season, 0.7 floor) multiply in management quality. `src/farmbench/engine/agronomy.ts` (1992-2005), `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (640-679), `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor`.
2. **FH-02 (Low)** - `withFieldAndZoneHistory`/`withFieldAndZoneHistoryOncePerCropYear` have test-only callers; production harvest uses `withHarvestHistoryOncePerCropYear` and the zone harvest mirror. `src/farmbench/engine/field-history.ts` (424-490); `src/farmbench/engine/crop-completion-harvest.ts` (154-172); `src/farmbench/engine/crop-zone-commit.ts` (1104).
3. **FH-03 (Low)** - `plantingRotationQuality`/`withPlantingHistoryQuality` have test-only callers; the live path is `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor`. `src/farmbench/engine/field-history.ts` (660-701); `src/farmbench/engine/agronomy.ts` (1992-2005).
4. **FH-04 (Low)** - The strict `ROTATION_REJECTED` branch of `rotationAcceptance` is unreachable in production: no caller passes `policy: 'strict'`. `src/farmbench/engine/field-history.ts#rotationAcceptance` (206-214); `src/farmbench/tools/registry-work-order-planting.ts` (290-334) only warns.

See `findings-and-fixes.md` and `verification.md`.
