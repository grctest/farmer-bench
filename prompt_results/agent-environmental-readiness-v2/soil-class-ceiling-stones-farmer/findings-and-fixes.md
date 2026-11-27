# Findings and fixes — soil-class ceiling stones farmer (v2)

Original source audit; no live model provider used.

## Severity summary

| ID | Severity | Title | Stages |
|---|---|---|---|
| C-01 | **High** | Wet-ground compaction uplift is fed static saturation; wet amplifier never fires | 3 |
| C-02 | **High** | Stale-lime yield factor is dead code and the 3-season window is unreachable in a scored year | 5 |
| C-03 | Medium-High | Seed 1 unprofitable; no class-centred counterfactual | 6 |
| C-04 | Medium | Combined `soilGradingQualityFactor`/`compactionYieldFactor`/`stoneQualityFactor` uncalled; settlement uses divergent paths | 2,4 |
| C-05 | Medium | Stone dockage limited to potato/sugar beet; no class/stone multipliers in `get_field_status` | 1,4 |

---

### C-01 — High — Wet-ground compaction uplift uses static saturation

- **Evidence:** `compactionUplift` supports a dynamic `waterFilledPoreSpace` input and only applies its wet multipliers when `wetness > 0.85` (`src/farmbench/engine/soil-grading.ts:93-119`). Both production callers pass `saturation: field.soil.saturation` (a static 0.24–0.51 texture constant, `src/farmbench/engine/soil.ts:101-144`) and omit `waterFilledPoreSpace`: `src/farmbench/engine/crop-completion.ts:680-711` and `src/farmbench/engine/crop-operations.ts:1091-1105`. The adjacent `saturation > 0.85 ? 0.15 : 0` terms are likewise unreachable.
- **Why it blocks:** the persona's decision to avoid working wet ground has no compaction or yield consequence.
- **Fix:** pass `waterFilledPoreSpace: waterFilledPoreSpace(field.soil)` at both call sites and replace the static checks; add a seeded wet-pass vs dry-pass compaction/yield/NAV test.

### C-02 — High — Stale lime is observed only and unreachable

- **Evidence:** `limeStalenessYieldFactor`/`soilGradingQualityFactor` have no callers (`src/farmbench/engine/soil-grading.ts:270-297`); `limeStaleStatus` is used only by `observe-alerts.ts:1301-1313` and `observability.ts:966-968`. `LIME_STALE_DAYS = 1095` (`:190-193`) and no opening sets an old lime application, so `stale` is always false in a 365-day year.
- **Why it blocks:** the "stale lime ceiling drag" lever cannot be seen or acted on and never reaches yield.
- **Fix:** apply the factor at settlement; add a stale-lime opening or reachable override; expose the staleness reason and `enablingTool: 'soil_test'`; add a counterfactual.

### C-03 — Medium-High — Profitability and class counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: −470,673`, `profitable: false`. `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`) has `compaction_stone` but no soil-class lens.
- **Why it blocks:** no profitable example seed and no score-level proof of the class ceiling.
- **Fix:** publish a profitable baseline; add an A-vs-C soil-class NAV band.

### C-04 — Medium — Divergent grading settlement paths

- **Evidence:** `compactionYieldFactor`, `stoneQualityFactor`, `limeStalenessYieldFactor` and `soilGradingQualityFactor` are defined but uncalled (`soil-grading.ts:125-130,161-170,270-297`). Settlement instead inlines `soilClassMultiplier` (`crop-completion.ts:577`), a `1 − 0.2×compaction` factor in NAV (`scoring.ts:311`) and `stoneDockage` (`:911`).
- **Why it blocks:** the agent cannot rely on the documented combined factor and the magnitudes can drift between paths.
- **Fix:** route settlement through one published aggregate or document the canonical path per lever with a parity test.

### C-05 — Medium — Narrow dockage and implicit class multiplier

- **Evidence:** `STONE_SENSITIVE_CROPS` is only `{potato, sugar_beet}` (`soil-grading.ts:173-176`; `crop-completion.ts:911`). `get_field_status` returns `soilClass`, `stoneLoad`, `compaction`, `limeStatus` but not the numeric class multiplier (`observability.ts:273-276`).
- **Why it blocks:** stone is irrelevant to the standard grain rotation and the agent cannot quantify the class ceiling.
- **Fix:** route harvest through `stoneQualityFactor` and publish the class multiplier/dockage percentage in `get_field_status`.

## Resolved since the prior audit (verified, not reported as gaps)
- `stoneLoad` is initialized from texture with a seeded draw (`src/farmbench/engine/scenario.ts:442-445`; `soil-grading.ts:147-159`) — previously F-01.
- Stone bruise dockage and damage probability reach harvest settlement (`src/farmbench/engine/crop-completion.ts:911-913,1087-1108,1253-1266`) — previously F-03.
- Compaction reaches crop quality and NAV (`crop-completion.ts:706-711`; `scoring.ts:311-327`) — previously F-02/F-10 (the *wet amplifier* remains broken, C-01).
- Class ceiling applied at settlement via `yieldPotential` (`crop-completion.ts:577`; `yield.ts:17-24`).
- Lime status/staleness observable (`observability.ts:966-968`; `observe-alerts.ts:1301-1313`) — the yield effect remains dead (C-02).

## Recommended fix order
1. C-01 and C-02 (make the two inert levers consequential).
2. C-04 (unify settlement paths) and C-05 (expose multipliers, widen dockage).
3. C-03 (profitable seed + class counterfactual) and regenerate reference artifacts.
