# Stage 5 — Management practices: best and worst

**Stage question:** Do the interseeding, grazing and termination seams change persisted state, and is blocked work recoverable rather than paid and forgotten?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `plant_intercrop` is a real handler that pays seed cost and writes `field.intercrop` | `src/farmbench/tools/registry/intercropping.ts` (order 151) → `src/farmbench/engine/intercropping.ts#plantIntercrop` | source-verified | confirmed |
| It grants the full cover biomass at planting | `src/farmbench/engine/intercropping.ts#plantIntercrop` (`forageKgHa + profile.forageKgHa`, `COVER_MIX_FULL_BIOMASS_KG_HA = 6178`) | source-verified | **defect (CM-05, Medium)** |
| It charges a provisional seed cost (4,600¢/ac) | `INTERCROP_PROFILES.cover_mix.seedCostCentsPerAcre`, `#plantIntercrop` (line ~182-185) | source-verified | confirmed |
| `terminate_intercrop` requires 30-day age and banks N/residue | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `#INTERCROP_MIN_TERMINATION_AGE_DAYS` | source-verified | confirmed |
| `terminate_intercrop` posts no service credit | no `SOIL_SERVICE_CREDIT_MEMO` caller outside `crop-operations.ts`; `grep` shows the only posting at `crop-operations.ts` ~1534 | source-verified | **defect (CM-02, High)** |
| `graze_cover_crop` is a real handler (feed, manure, rest, cap) | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified | confirmed |
| Grazing is unavailable without a herd | `src/farmbench/tools/registry/intercropping.ts` (line 53, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`) | source-verified | **CM-07 (Medium)** |
| Grazing can still refuse a cover-only field with no intercrop row | `grazeCoverCrop` accepts a `cover_mix` cropStand as a source (lines ~269-283) | source-verified | confirmed |
| Blocked work is recoverable with an enabling tool | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'terminate_crop'`, `alternativeTool: 'start_work_order'` (`registry/intercropping.ts` ~113-124) | source-verified | confirmed |
| Intercrop competition applies for 60 days only | `src/farmbench/engine/intercropping.ts#intercropFactor` (line ~510) | source-verified | confirmed |
| Intercrop quality factor is live in agronomy | `src/farmbench/engine/agronomy.ts` ~1797 (`intercropFactor`) | source-verified | confirmed |
| Termination alerts and graze preconditions are published | `src/farmbench/engine/intercropping.ts#intercropAlerts` | source-verified | confirmed |

## Trace

`plant_intercrop{companionId:'cover_mix'}` → `plantIntercrop` (pays `acres × 4,600¢`, writes `intercrop` and `forageKgHa += 6,178`) → daily agronomy applies `intercropFactor` for 60 days → `graze_cover_crop` (needs herd, respects `PADDOCK_REST_DAYS_REQUIRED`, min 800 kg/ha residual, max 8 records) or `terminate_intercrop` (age ≥ 30) → banks 43 kg/ha N, residue `biomass × 0.6`, clears forage, stamps `terminatedYearIndex`.

## Gaps

- CM-05: the interseed seam grants full biomass/credit at planting, so the N credit is not attributable to grown biomass.
- CM-02: no service credit on the intercrop termination path.
- CM-07: the no-herd persona cannot graze, so one of the three seams is unreachable for it.
- No runtime probe.
