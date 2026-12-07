# Findings and fixes

Counts: **High 2 · Medium 3 · Low 2**.

## High

### F-H1 — Footbath silently opts a herd into the full parasite programme

- Where: [[src/farmbench/engine/livestock-husbandry.ts#recordFootbath]], [[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]], [[src/farmbench/tools/livestock/registry-livestock-parasites.ts]] footbath action
- What: `recordFootbath` always creates `parasiteProgramme`. That moves the herd from the standalone lameness branch (penalty only at score >= 2) to the programme branch, whose wet-month 0.25 penalty is unconditional. A herd that had score 1 pays nothing before the bath but 0.25/day after 21 days. Once any tracked field exists, `programmeActive` turns on the FEC, housing and fly legs too.
- Fix: store the footbath stamp outside `parasiteProgramme` (or gate the wet-month leg on `programmeActive` and keep the lameness branch while no other programme fields exist).

### F-H2 — `SHEAR_HEAT_RECOVERY_SHARE` is dead

- Where: [[src/farmbench/engine/livestock-husbandry.ts#SHEAR_HEAT_RECOVERY_SHARE]]
- What: declared as 0.5 and never read in `src/`. The live relief is whatever `heatFactorForHerd` does with the `shorn` flag, so the published recovery share is not the authority and docs overstate the payoff.
- Fix: apply it in the shorn heat-factor computation, or remove it and document the real recovery factor.

## Medium

### F-M1 — Barn hygiene does not feed lameness or fly pressure

- Where: [[src/farmbench/engine/predation.ts#checkBarnHygiene]], [[src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd]]
- What: hygiene sets bedding/pest/lastHygieneDay, but lameness reads footbath age, wet, density and health/disease, and the programme housing check reads `parasiteProgramme.housingCheckOrdinal`. The advertised pest/lameness benefit is absent.
- Fix: feed `lastHygieneDay`, `beddingConditionPct` and `pestCount` into lameness and fly-strike pressure.

### F-M2 — Shear relief months are report-only

- Where: [[src/farmbench/engine/livestock-husbandry.ts#SHEAR_HEAT_RELIEF_MONTHS]], [[src/farmbench/tools/registry/animal-care.ts]] shear result
- What: the months drive only a `heatRelief` boolean in the tool output; live relief is the flat 120-day `SHEAR_RELIEF_DAYS` window. A month-1 shear reports no heat relief yet grants 120 days.
- Fix: gate the relief window by month, or drop the month list from the readout.

### F-M3 — Two footbath paths with divergent side effects

- Where: [[src/farmbench/tools/registry/animal-care.ts]] `dip_footbath` (order 94.4) vs [[src/farmbench/tools/livestock/registry-livestock-parasites.ts]] `footbath`
- What: both charge ~1,000 c and stamp the bath, but only the parasite path writes `footbathRotationId`; the animal-care path does not, so rotation tracking and the "rotated product" logic can disagree depending on which tool the agent used.
- Fix: route both through one handler that stamps the bath and the rotation id.

## Low

### F-L1 — `pestCount` is a cosmetic random draw

- Where: [[src/farmbench/engine/predation.ts#checkBarnHygiene]]
- What: `Math.floor(uniform(...) * 6)` ignores prior pests and bedding, so cleaning can raise pests.
- Fix: derive pests from bedding condition, density and season with a decayed history.

### F-L2 — Footbath description over-promises

- Where: [[src/farmbench/tools/registry/animal-care.ts]] `dip_footbath` description
- What: it says the bath clears the wet-weather lameness penalty "for 21 days", but it permanently disables the standalone lameness branch and the programme wet penalty returns after the interval.
- Fix: align the description with the actual branch behaviour, or make the effect truly interval-scoped.
