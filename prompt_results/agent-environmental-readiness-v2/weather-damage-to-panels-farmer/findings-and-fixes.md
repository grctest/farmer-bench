# Findings and fixes — weather damage to panels

Verdict **READY-WITH-GAPS**: storm damage is real in condition, resale and NAV, but hail is
not swath-localized to structures and fire is double-counted.

## F1 [High] Fire damages structures twice in one tick

- **Where:** `src/farmbench/engine/events.ts:1054` (`burnedStructures` targeted burn) and
  `src/farmbench/engine/events.ts:1189` (`applyStructureWeatherDamage` with `fire` in
  `STRUCTURE_DAMAGE_EVENT_IDS`, `src/farmbench/engine/infrastructure-assets.ts:114`).
- **Why:** the same fire can lose up to 40% condition in the generic pass on top of the
  targeted burn, and the write-downs stack in NAV.
- **Fix:** drop `'fire'` from `STRUCTURE_DAMAGE_EVENT_IDS`, or skip the generic pass when a
  targeted burn already ran.
- **Evidence:** source-verified.

## F2 [High] Hail swath never reaches structures/panels

- **Where:** `src/farmbench/engine/weather.ts#hailSwathIntensity` / `#hailDamageForField`
  feed crop kill only; `src/farmbench/engine/events.ts` passes `eventSeverityMagnitude` to
  `applyStructureWeatherDamage`.
- **Why:** a hail event damages every structure equally, including ones outside the swath,
  so siting/protection cannot matter.
- **Fix:** derive per-structure severity from the swath (map structure → field) and extend
  `applyStructureWeatherDamage` to accept a per-id severity map.
- **Evidence:** source-verified.

## F3 [Medium] Generic structure pass ignores exposure scope

- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (targets empty and no `fieldId` → all structures).
- **Fix:** call it with explicit `structureIds` (field-linked structures plus exposed
  infrastructure assets) from `createEventSystem`.
- **Evidence:** source-verified.

## F4 [Medium] Missing site structure falls back to full condition

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
  (`structure?.condition ?? 100`).
- **Why:** a deleted or renamed structure keeps full metered output.
- **Fix:** treat a missing structure as 0 condition or refuse with `PRECONDITION_FAILED`.
- **Evidence:** source-verified.

## F5 [Medium] No paired storm-vs-repair counterfactual

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` lens registry.
- **Why:** "repair is worthwhile" is unproven; the prompt notes a 1-day condition proxy.
- **Fix:** add a multi-day `panel_storm`/`panel_protected` lens and regenerate the reference
  artifact through the sanctioned script.
- **Evidence:** source-verified (registry) + committed-artifact (reference baseline).

## F6 [Low] Contracted floor pays a destroyed array

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE`.
- **Fix:** scale or withhold the floor when condition is zero.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `CALIBRATED_EXTREMES` are default-enabled and reachable.
- **source-verified** `applyStructureWeatherDamage` lowers condition and resale together.
- **source-verified** energy settlement derates by structure condition.
- **source-verified** flood exposure prices cold stores with damage/protection factors.
