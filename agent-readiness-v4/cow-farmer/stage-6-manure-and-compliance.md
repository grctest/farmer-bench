# Stage 6 — Manure and compliance (v4)

## Intended behavior

`lat.md/environmental-systems.md#Manure management` and `prompts/02-cow-farmer.md` §3.6 require MMP threshold/fees, `manage_manure` storage/haul/application, setback and winter-ban rules, and waste deadlines to reach agent-facing state.

## Current state

**Works.** MMP animal-unit applicability is derived from the live herd (`src/farmbench/engine/manure-management.ts:93-102`) and a `register` writer exists in `src/farmbench/tools/registry/manure-storage.ts#manage_manure`. `MMP_ANIMAL_UNIT_THRESHOLD = 500` and the annual fee are published (`manure-management.ts:10-17`); storage/setback/application mechanics are real mutations. The CHANGELOG's environmental pass priced structure/soil quality into NAV.

**Broken/missing — F17 (Medium, still-open).** The 500-AU threshold stays unreachable within cattle head caps (v3 probe: 20 dairy ≈ 20.3 AU, effective 400, `safo_exempt`), there is no MMP alert in observation, and `manage_manure register` writes storage facilities rather than the `compliance.manureFacilities` structure that `manureManagementStatus` reads (`manure-management.ts:74`). No new probe was run in v4; source shape is unchanged.

**Exact fix.** Lower/scale the threshold or let storage registration contribute design AU; add an MMP alert to `allAlerts`; add a compliance-facility writer so registration is observable.

## Verdict

Manure mechanics settle, but the MMP regime is effectively unreachable and invisible to a cattle-only agent.
