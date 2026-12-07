# Stage 7 — Growth and monitoring

**Stage question:** Does the perennial stand actually advance per cut across years, with stand-age decay and establishment read by the decision path, and is the state observable?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Stand creation | `src/farmbench/engine/phenology.ts:374` (`createCropStand`) | source-verified | confirmed |
| Daily GDD | `phenology.ts:439` (`gddForDay`) | source-verified | confirmed |
| Machine stage | `phenology.ts:465` (`stageForGdd`), `:588` (`stageForStandGdd`) | source-verified | confirmed |
| Alfalfa forage stage ladder | `phenology.ts:482` (`alfalfaForageStageForGdd`) | source-verified | confirmed |
| Climate-aware advance | `phenology.ts:1129` (`advanceStandDayWithClimate`) | source-verified | confirmed |
| Effective GDD + photoperiod | `phenology.ts:1064` (`effectiveGddForDay`), `:1011` (`photoperiodFactor`) | source-verified | confirmed |
| Stage-gated daily quality | `phenology.ts:740` (`dailyQualityProduct`) | source-verified | confirmed |
| Stand-age factor read in agronomy decision path | `src/farmbench/engine/agronomy.ts:2041` (`alfalfaStandAgeFactor`) | source-verified | confirmed |
| Stand-age factor in harvest quality overlay | `crop-quality.ts:608`, `:1950` (`forageMaturityFeedFactor`) | source-verified | confirmed |
| −8%/yr after year 1, floor 0.65 | `crop-quality.ts:592-595` | source-verified | confirmed |
| Perennial stand persists across cuts | `src/farmbench/engine/crop-completion-harvest.ts:196-219` (`valuation.kind === 'perennial'` resets stand, increments `cutIndex`) | source-verified | confirmed |
| Stand age/cuts published in field status | `src/farmbench/tools/registry/observability.ts:975-979` | source-verified | confirmed |

## Full trace

Night tick (`agronomy.ts`) → `advanceStandDayWithClimate` → `effectiveGddForDay`/`photoperiodFactor` → `stageForStandGdd`/`alfalfaForageStageForGdd` → `dailyQualityProduct` → `managementQuality` includes `alfalfaStandAgeFactor` (`agronomy.ts:2041`) → yield/quality → `get_field_status` (`observability.ts:975`).

## Source-verified specifics

- The stand is not destroyed at harvest: a perennial valuation keeps `cropStand`, resets GDD/quality, and increments `cutIndex`, which is the correct regrowth model.
- Stand age is `yearIndex - plantingYear + 1`, so year 1 = 1.0, year 2 = 0.92, … floor 0.65 at year ~5.4.

## Gaps

- `lat.md/crop-operations.md:51` and `crops.md` describe a 12%/yr decay; the source is 8%/yr. This is documentation drift only (AF-ALF-L2). Source matches the prompt.
- No runtime probe of multi-year stand aging.
