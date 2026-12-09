# Findings and fixes

Counts: **High 2 · Medium 3 · Low 2**. Enhanced: **High 1 · Medium 4 · Low 2**
(F-H2 High -> Medium; NEW-01 Low added). Original IDs and text kept; corrections
annotated.

## High

### F-H1 — Footbath silently opts a herd into the full parasite programme

- Where: [[src/farmbench/engine/livestock-husbandry.ts#recordFootbath]], [[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]], [[src/farmbench/tools/livestock/registry-livestock-parasites.ts]] footbath action
- What: `recordFootbath` always creates `parasiteProgramme`. That moves the herd from the standalone lameness branch (penalty only at score >= 2) to the programme branch, whose wet-month 0.25 penalty is unconditional. A herd that had score 1 pays nothing before the bath but 0.25/day after 21 days. Once any tracked field exists, `programmeActive` turns on the FEC, housing and fly legs too.
- Fix: store the footbath stamp outside `parasiteProgramme` (or gate the wet-month leg on `programmeActive` and keep the lameness branch while no other programme fields exist).
- Re-verified: `livestock-husbandry.ts:158-165` (`recordFootbath` merges into `parasiteProgramme`), `:551` (standalone lameness branch only when `programme === undefined`), `:905-919` (wet leg not gated on `programmeActive`) (source-verified).

### F-H2 (High -> Medium) — `SHEAR_HEAT_RECOVERY_SHARE` is dead

- Where: [[src/farmbench/engine/livestock-husbandry.ts#SHEAR_HEAT_RECOVERY_SHARE]]
- What: declared as 0.5 and never read in `src/`. The live relief is whatever `heatFactorForHerd` does with the `shorn` flag, so the published recovery share is not the authority and docs overstate the payoff.
- Fix: apply it in the shorn heat-factor computation, or remove it and document the real recovery factor.
- Re-verified: `SHEAR_HEAT_RECOVERY_SHARE` occurs only at its declaration (`livestock-husbandry.ts:1807`) (source-verified). **Re-graded High -> Medium:** the live authority is `SPECIES_HEAT_RECOVERY_SHARE` (`livestock-ration.ts:983-991`), whose sheep entry is exactly 0.5, applied by `heatFactorForHerd` (`:1040-1041`). Today's payoff therefore matches the published number; the defect is a dead duplicate that can drift, not a wrong payoff.
- Improved fix: do **not** add a second recovery share on top of `heatRecoveryShareFor` - that would double-count relief. Either make `SPECIES_HEAT_RECOVERY_SHARE.sheep` import `SHEAR_HEAT_RECOVERY_SHARE` (one authority) or delete the shearing constant and document the species table. Regression: shorn-sheep heat factor is bit-identical today, and a change to the single authority moves shelter and shear relief together.

## Medium

### F-M1 — Barn hygiene does not feed lameness or fly pressure

- Where: [[src/farmbench/engine/predation.ts#checkBarnHygiene]], [[src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd]]
- What: hygiene sets bedding/pest/lastHygieneDay, but lameness reads footbath age, wet, density and health/disease, and the programme housing check reads `parasiteProgramme.housingCheckOrdinal`. The advertised pest/lameness benefit is absent.
- Fix: feed `lastHygieneDay`, `beddingConditionPct` and `pestCount` into lameness and fly-strike pressure.
- Re-verified: `predation.ts:566-601`; `livestock-husbandry.ts:2018-2040` (source-verified).

### F-M2 — Shear relief months are report-only

- Where: [[src/farmbench/engine/livestock-husbandry.ts#SHEAR_HEAT_RELIEF_MONTHS]], [[src/farmbench/tools/registry/animal-care.ts]] shear result
- What: the months drive only a `heatRelief` boolean in the tool output; live relief is the flat 120-day `SHEAR_RELIEF_DAYS` window. A month-1 shear reports no heat relief yet grants 120 days.
- Fix: gate the relief window by month, or drop the month list from the readout.
- Re-verified: `animal-care.ts:862-869`; `livestock-husbandry.ts:1801-1832` (`shearReliefActive` uses only `SHEAR_RELIEF_DAYS`) (source-verified). The prompt's "resolved" note covers only the reported boolean, not the live window.

### F-M3 — Two footbath paths with divergent side effects

- Where: [[src/farmbench/tools/registry/animal-care.ts]] `dip_footbath` (order 94.4) vs [[src/farmbench/tools/livestock/registry-livestock-parasites.ts]] `footbath`
- What: both charge ~1,000 c and stamp the bath, but only the parasite path writes `footbathRotationId`; the animal-care path does not, so rotation tracking and the "rotated product" logic can disagree depending on which tool the agent used.
- Fix: route both through one handler that stamps the bath and the rotation id.
- Re-verified: `animal-care.ts:1898-1923`; `registry-livestock-parasites.ts:185-229` (source-verified). Scope extension: the parasite path also grants `+1` health (`:214`) that the animal-care path does not.

## Low

### F-L1 — `pestCount` is a cosmetic random draw

- Where: [[src/farmbench/engine/predation.ts#checkBarnHygiene]]
- What: `Math.floor(uniform(...) * 6)` ignores prior pests and bedding, so cleaning can raise pests.
- Fix: derive pests from bedding condition, density and season with a decayed history.
- Re-verified: `predation.ts:590-596` (source-verified). **Correction:** `pestCount` is not purely cosmetic - it feeds predation pressure (`predation.ts:831,890`). The defect is that the draw is independent of prior state and hygiene, so cleaning can increase it.

### F-L2 — Footbath description over-promises

- Where: [[src/farmbench/tools/registry/animal-care.ts]] `dip_footbath` description
- What: it says the bath clears the wet-weather lameness penalty "for 21 days", but it permanently disables the standalone lameness branch and the programme wet penalty returns after the interval.
- Fix: align the description with the actual branch behaviour, or make the effect truly interval-scoped.
- Re-verified: `animal-care.ts:1887-1888` (source-verified).

## New findings (enhancement pass)

### NEW-01 (Low) — Unmanaged fly-season fallback fabricates a parasite programme and emits programme-specific notices

- Where: [[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]] (`:425-450`).
- What: when no programme exists and it is fly season, the code calls `programmePenalties` with `activeProgramme: true`, `lastFecOrdinal: null` and null fly/housing stamps. The herd is charged the FEC leg (0.15), the fly band, the wet-month footbath leg and the 180-day housing-check leg in one tick, and the notices include "no FEC-driven drench plan" and "lice/mange housing check overdue" even though there is no programme. The agent cannot tell whether those notices describe a real programme or the unmanaged fallback.
- Fix: pass `activeProgramme: false` and suppress programme-only notices in the fallback, or emit one explicit unmanaged-herd notice with the enabling tool and keep only the fly leg.
- Positive regression: an unmanaged herd in fly season gets the fly-strike penalty and one actionable notice; a managed herd still gets the FEC/housing notices.
- Negative regression: an unmanaged herd's fly-season mortality is unchanged.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F-H1 | Confirmed |
| F-H2 | Corrected (High -> Medium; fix retargeted) |
| F-M1 | Confirmed |
| F-M2 | Confirmed |
| F-M3 | Confirmed (scope extended) |
| F-L1 | Corrected (wording: not cosmetic) |
| F-L2 | Confirmed |
| NEW-01 | New (Low) |

Totals: confirmed 5, corrected 2, invalidated 0, new 1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-H1 | High | OPEN | `recordFootbath` (`livestock-husbandry.ts:158-165`) always writes `parasiteProgramme`; the standalone lameness branch runs only when it is undefined (`:551`) and the wet leg is not gated on `programmeActive` (`:905-919`). |
| F-H2 | Medium | OPEN | `SHEAR_HEAT_RECOVERY_SHARE` (`livestock-husbandry.ts:1807`) still has no reader; the live authority is `SPECIES_HEAT_RECOVERY_SHARE.sheep` (`livestock-ration.ts:983-991`) through `heatFactorForHerd` (`:1040-1041`). |
| F-M1 | Medium | OPEN | `lamenessScoreForHerd` (`livestock-husbandry.ts:2148-2170`) reads footbath age, wet, density and health only; `checkBarnHygiene` (`predation.ts:566-601`) writes bedding/pest/hygiene state that no lameness or fly path consumes. |
| F-M2 | Medium | OPEN | `SHEAR_HEAT_RELIEF_MONTHS` only drives the `heatRelief` boolean (`animal-care.ts:836`); the live window is `SHEAR_RELIEF_DAYS` through `shearReliefActive` (`livestock-husbandry.ts:1823-1832`). |
| F-M3 | Medium | OPEN | `dip_footbath` (`animal-care.ts:1882-1893`) stamps the bath without `footbathRotationId` or the +1 health the parasite path writes (`registry-livestock-parasites.ts:210-218`). |
| F-L1 | Low | OPEN | `pestCount` is `floor(uniform(...) * 6)` (`predation.ts:590-596`), independent of prior pests, bedding or hygiene, yet it feeds predation pressure (`:831,890`). |
| F-L2 | Low | DUPLICATE prompt_results/agent-environmental-readiness-v2/weather-fly-lameness-farmer#F-H1 | The 21-day description (`animal-care.ts:1858`) over-promises the same footbath-into-programme behaviour as F-H1; one root cause, one fix. |
| NEW-01 | Low | OPEN | The unmanaged fly-season fallback calls `programmePenalties({ activeProgramme: true, ... })` (`livestock-husbandry.ts:425-449`), charging the FEC, wet-month and housing legs and their notices with no programme. |
<!-- closure-pass:end -->
