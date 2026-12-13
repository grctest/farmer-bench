# Potato late-blight wet-canopy farmer - agentic readiness audit

Prompt: `prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`
Lens: mild wet-canopy days and prior potato seasons driving late-blight pressure into potato quality and harvest grading.
Evidence basis: source-verified static audit of current `src/farmbench`; runtime not re-probed (no dispatcher probe, no live model provider, no full test suite). Fixed setup if runtime were used: `--seed 1`, current ruleset, "standard diversified farm", 365-day horizon.

## Overall verdict

**Partial.** The pressure helper is live, not dead: the agronomy Night pass recomputes `potatoBlightPressure` from weather, stage and potato history, persists it on `field.cropQuality`, multiplies the nightly quality product by `potatoBlightQuality`, and harvest reads it into `potatoCureOutcome`, the timing adjustment, the lot grade and the lot value. But the pressure is a pure weather snapshot - wetness hours, humidity and accumulation are ignored, spray and variety resistance never change it, and the outlet grade matrix is advisory only.

## Technical result

- Pressure: `potatoBlightPressure` = `(0.75 x temperature x moisture + rotation) x canopy`, with temperature a 10-30 C envelope on the daily mean, moisture `min(1, precipMm/4)` and rotation `min(0.25, priorPotatoSeasons x 0.08)` (`src/farmbench/engine/crop-quality.ts:63-102`).
- Quality: `potatoBlightQuality` = `clamp(1 - 0.6 x pressure, 0.4, 1)` (`src/farmbench/engine/crop-quality.ts:106-109`), applied every Night to the quality product (`src/farmbench/engine/agronomy.ts:1709`) and persisted (`1542`).
- Harvest: `potatoCureOutcome` folds blight into grade/storability (`src/farmbench/engine/crop-quality.ts:136-200`, reachable from `913-930`); `potatoBlightTimingAdjustment` folds the fungicide window into `diseaseFactor`/`diseaseGrade` (`src/farmbench/engine/crop-completion-harvest.ts:981-1005`; `src/farmbench/engine/crop-quality.ts:2000-2030`), and both reach `worstGrade` and `settledValueFactor` (`src/farmbench/engine/crop-completion-harvest.ts:1169-1178`, `1245-1258`, `1334-1360`).
- Broken/partial: spray and variety never change persisted pressure (PB-1); wetness/humidity ignored and no accumulation (PB-2); the outlet grade matrix is advisory (PB-3); dead helper (PB-4); unused cure field (PB-5); rotation ignores years since (PB-6); harvest reads last Night's snapshot with a masking fallback (PB-7); no potato-blight counterfactual lens (PB-8).

## Economic result

Runtime not re-probed, so no measured profit. Statically: blight pressure lowers the nightly quality product (up to a 60% multiplier), lowers cure grade (`sample` at pressure >= 0.55 unsprayed) and storability (which drives the 1-12% monthly storage loss band), and multiplies lot value at harvest. A sprayed-in-window field keeps `US No. 1`/`US No. 2` with at most a 10% value cut; an unsprayed high-pressure field settles `sample` at 0.6x disease value. The counterfactual is unmeasured and no lens exists (PB-8).

## Document index

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: wet-canopy days, potato history, pressure |
| [02-pressure.md](02-pressure.md) | Pressure derivation from seeded wet days and rotation |
| [03-intervention.md](03-intervention.md) | Spray/variety effects on persisted pressure |
| [04-quality.md](04-quality.md) | Quality, timing adjustment, harvest grade and cure |
| [05-profit.md](05-profit.md) | Settlement and fixed-seed counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was verified, how, and what was not |

## Finding counts

Critical 0, High 0, Medium 4, Low 4 (see [findings-and-fixes.md](findings-and-fixes.md)).
