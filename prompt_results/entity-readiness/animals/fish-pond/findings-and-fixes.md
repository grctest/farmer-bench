# Findings and fixes - fish pond

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| FP-F04 | Medium | Water-shortfall and feed-quality consequences reach mortality/growth only through unverified fields |
| FP-F01 | Low | Pond season start/end values not re-read, so 120-day-window feasibility is not concluded |
| FP-F03 | Low | Post-harvest residue/nutrient path not established from source |

## [INVALIDATED] FP-F04 - Consequence depth (Medium)

- Where: `src/farmbench/engine/animal-enterprises.ts` aquaculture Night/update helpers.
- Fix: trace and, if missing, add explicit pond-health and weight terms from water/feed state; add an invariant that fish count never exceeds stocked capacity.
- Positive regression: low water or overfeeding lowers survivors/weight at harvest.
- Negative regression: adequate water and feed reach the 1.5 lb target.
- Reason: the consequence chain is present in current source - delivered water shortage raises `resourceStress`, cutting health and raising mortality (`animal-enterprises.ts:893-935`); over-ration costs health and under-ration halves growth-day accrual (`:907-943`); shortage, mortality and health are persisted and surfaced (`:963-975`, `1049-1099`). The count is also clamped to the stocked number (`:929-935`). The proposed capacity invariant remains a suggestion, not an established defect. (source-verified)

## [INVALIDATED] FP-F01 - Season length (Low)

- Where: `POND_SEASON_START_DAY`/`POND_SEASON_END_DAY`.
- Fix: read the constants and assert `end - start >= FISH_GROWTH_DAYS`; if shorter, raise a finding.
- Positive regression: a season at least 120 days admits a full grow-out.
- Negative regression: out-of-season harvest is refused.
- Reason: the season is day 60 to day 330 (`lifecycle-chains.ts:318-322,356-357`), i.e. 270 days, which is longer than `FISH_GROWTH_DAYS = 120` (`animal-enterprises.ts:55`); growth-day accrual is one per Night at health >= 50 (`:939-943`), so the 120-day window fits inside the season within the 365-day horizon. No impossibility exists. (source-verified)

## FP-F03 - Residues (Low)

- Where: pond aftermath helpers.
- Fix: document the safe exclusion or add a nutrient credit with once-only accounting.
- Positive regression: residues are either credited once or charged as disposal.
- Negative regression: no double credit.
- Re-verified: harvest stamps `residueLb = survivors * POND_RESIDUE_LB_PER_FISH` on the pond (`animal-enterprises.ts:118-119,1453-1459`), the state invariant only checks it is a non-negative finite number (`state/invariants-extra.ts:234-235`), and no nutrient-credit consumer reads it. That is a documented safe exclusion; the remaining work is to credit it once or state the exclusion in the tool docs. (source-verified)

## New findings (enhancement pass)

### NEW-01 - Survival floor silently stops mortality at 40% (Low)

- Where: `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (`:924-935`).
- Why: `survivalPct` is clamped to `Math.max(40, ...)` and the surviving count is derived from the ratio `survivalPct / previousSurvivalPct`; once survival reaches 40%, the ratio is 1 and no more fish die even though the 0.005/day rate plus stress keeps compounding. Mortality disposal cash (`:936-937`) and mass-mortality detection (`:1078-1087`) stop with it, so the advertised compounding is optimistic and the persisted `survivalPct` is not true survival. (source-verified)
- Fix: either publish the 40% floor as a design bound in the pond status readout, or remove it and clamp only at zero with a durable mass-mortality state. Positive regression: a pond under sustained stress keeps losing stock below 40% and posts disposal until zero. Negative regression: a healthy pond's survival matches `(1 - 0.005)^nights` and a 100% pond is unchanged. (runtime not re-probed)

### NEW-02 - Restocking inherits the previous cycle's residue and worst-night stamps (Low)

- Where: `src/farmbench/engine/animal-enterprises.ts#stockFishPond` (`:1267-1282`).
- Why: restock destructures out only the matured fields; `residueLb`, `worstNightDeaths`, `worstNightDeathsYearIndex/Day` and the aeration/treatment stamps from the prior cycle survive into the new one. `residueLb` is never credited, but `worstNightDeaths` is the persisted mass-mortality marker and would misreport a fresh pond. (source-verified)
- Fix: clear all pond-cycle fields on stock (residue, worst-night deaths, aeration/treatment stamps) in the same single writer. Positive regression: a restocked pond reports zero residue and no worst-night history. Negative regression: the pond's identity, acres, installed date and structure condition survive the restock. (runtime not re-probed)

## Enhancement pass summary

- FP-F04: Invalidated (Medium) - consequence chain is wired and persisted.
- FP-F01: Invalidated (Low) - 270-day season admits the 120-day grow-out.
- FP-F03: Confirmed (Low) - residue is a validated, documented safe exclusion.
- NEW-01: New (Low) - 40% survival floor caps mortality.
- NEW-02: New (Low) - restock keeps stale cycle fields.
- Runtime: not re-probed (no probe authorized).
