# Findings and fixes — weather damage to panels

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.
Enhanced in place: original IDs and text kept; corrections annotated.

## H1 [High] Panel/structure storm exposure is farm-wide and swath-blind

- Evidence: source-verified. `src/farmbench/engine/events.ts:1183-1189` calls `applyStructureWeatherDamage` with `assetIds` only (no `fieldId` or `structureIds`; `seed` is passed at `:1188` but the structures branch never uses it); `src/farmbench/engine/infrastructure-assets.ts:1264-1274` then skips the field filter and applies full regional `damagePct` to every structure. Infrastructure assets do use the swath (`infrastructure-assets.ts:1304-1314`), and crops do too (`src/farmbench/engine/agronomy.ts:1693-1722`).
- Why: the seeded hail swath is meant to spare fields kilometres apart (`weather.ts:1513-1560`), but a solar structure on a spared field is still destroyed. Siting and microclimate (`locationM`) cannot reduce panel exposure, so the "weather-damage" persona has no defensive lever.
- Exact fix: in `events.ts`, pass `fieldId`/`seed` per structure group, or resolve each structure's owning field and compute `hailSwathIntensity({ seed, day, fieldId, locationM })` as a per-structure severity multiplier (mirroring `infrastructure-assets.ts:1304-1314`). For energy structures, match by the `energyUse.fieldId` seam on the field rather than by id/name substring.
- Positive regression: hail day where the swath is 0 on the solar field but 1 on a near field → crops on the near field damaged, panel condition unchanged.
- Negative regression: swath 1 on the solar field → panel condition falls and settlement capacity factor drops.
- Re-verified: `events.ts:1183-1189`; `infrastructure-assets.ts:1261-1288` (structures), `:1289-1330` (assets with swath); `diversified-enterprises.ts:645-685`; `weather.ts:1519-1561` (source-verified).
- Improved fix: the structure-to-field association must exist before swath lookup. `convertFieldToEnergy` books the structure as `id: site.id` (`ENERGY-<year>-<n>`) with the generic name `<technology> energy installation` (`diversified-enterprises.ts:645-685`), so the existing `structure.id.includes(fieldId)`/`structure.name.includes(fieldId)` heuristic (`infrastructure-assets.ts:1266-1271`, `:1714-1717`) can never match an energy structure. Stamp `fieldId` on the structure record at creation, then resolve swath intensity per structure. Regression: a solar structure on a swath-0 field is undamaged while that field's crop is damaged; a swath-1 field still damages it.

## M1 [Medium] Calibrated extremes are largely advisory metadata

- Evidence: source-verified. `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:315-399`); `extremeEnabled` has one engine caller, for `heat_dome` (`src/farmbench/engine/events.ts:646`), plus the read-only outlook at `src/farmbench/tools/registry/events.ts:130`; `derecho`/`heat_dome` are `aspirational` with declared triggers the live generator does not honour (`calibrated-weather.ts:326-330`, `358-362`); live-hazard enforcement is opt-in (`lat.md/weather.md:15`).
- Why: the "extreme signal" the agent reads is honest but mostly descriptive; actual frequency comes from the event catalog, so the calibrated return intervals do not govern risk.
- Exact fix: either drive `rollEvents` probabilities from `extremeAnnualProbability`, or mark the outlook explicitly as "catalog-driven, calibrated bands informational" in `get_extreme_outlook`.
- Positive regression: a 1-in-3 hail band yields ~1/3 annual hail probability in the drawn events.
- Negative regression: disabling an extreme id removes it from the drawn set.
- Re-verified: `calibrated-weather.ts:315-399`; `events.ts:646`; `tools/registry/events.ts:130` (source-verified). **Correction:** `extremeEnabled` is consulted at two call sites, not one (engine heat dome and the outlook read); the substance of the finding is unchanged.

## M2 [Medium -> Low] Fire structure damage is not stamped as storm damage

- Evidence: source-verified. `src/farmbench/engine/events.ts:1046-1053` writes condition via `applyStructureConditionWrite` but sets no `stormDamagePct`, `lastStormDamageDay` or `cause`, unlike weather (`infrastructure-assets.ts:1281-1287`) and flood (`1737-1754`).
- Why: downstream observation/repair prompts keyed on storm-damage fields will not surface the burned structure, so the agent may miss the loss.
- Exact fix: return `{ ...applyStructureConditionWrite(...), stormDamagePct: damage, lastStormDamageDay: clock.day, cause: 'fire' }` in the structure map.
- Positive regression: fire event → structure shows `stormDamagePct > 0` and a repair prompt.
- Negative regression: no fire → no storm-damage stamp.
- Re-verified: `events.ts:1046-1053` (source-verified). **Correction / regrade Medium -> Low:** the same fire event also flows through `applyStructureWeatherDamage` (`events.ts:1174-1189`) because `fire` is in `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:113-119`), and that path does stamp `stormDamagePct`/`lastStormDamageDay`/`cause` on every structure (`:1281-1287`). The targeted write is unstamped, but the net state currently is, so the observation impact is masked by the duplicate path (NEW-01). Severity Low for the targeted path itself.
- Improved fix: fix NEW-01 first (remove `fire` from the general damage set), and add the stamp to the targeted fire write in the same change, otherwise the observation gap becomes real.

## L1 [Low] Stale claim: fire bypasses the canonical resale write

- Evidence: source-verified (contradicted). `events.ts:1049` calls `applyStructureConditionWrite`, which recomputes resale (`machinery.ts:521-533`).
- Why: the prompt's caveat is no longer accurate for the structure fire path; recorded so later readers do not chase a fixed bug.
- Exact fix: none in code; update the design note if it repeats the claim.
- Positive regression: n/a (documentation).
- Negative regression: n/a.
- Re-verified: `events.ts:1049`; `machinery.ts:515-533` (source-verified).

## New findings (enhancement pass)

## NEW-01 [Medium] Fire is applied twice: targeted burn plus farm-wide storm damage

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/infrastructure-assets.ts:113-119` (`fire` in `STRUCTURE_DAMAGE_EVENT_IDS`), `src/farmbench/engine/events.ts:982-994` (targeted 25-point burn), `:1046-1053` (targeted write), `:1174-1189` (general damage loop), `infrastructure-assets.ts:1255-1288` (all structures), `:1289-1330` (all infrastructure assets), `src/farmbench/catalog/data/events/events.json:59` (`fire` event exists).
- **Why:** the same triggered fire event that burns one structure for 25 points also reaches `applyStructureWeatherDamage`, which applies `severity * 40` condition loss to **every** structure and every infrastructure asset. A low-severity fire (0.4) costs every structure 16 points on top of the targeted 25. This over-writes NAV farm-wide and makes the targeted burn redundant; it also masks M2.
- **Exact fix:** remove `'fire'` from the structure/asset damage event set (or filter it at `events.ts:1176-1180`) and keep the targeted fire path, adding the storm-damage stamp there. If fire spread is intended, model it explicitly as a bounded per-structure spread rather than the regional storm formula.
- **Positive regression:** one fire event reduces exactly the targeted structure by 25 points and leaves all other structures and assets untouched.
- **Negative regression:** hail/derecho/blizzard still damage all exposed structures and assets as before.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| H1 | Confirmed (evidence detail corrected; improved fix) |
| M1 | Corrected (caller count) |
| M2 | Corrected (Medium -> Low; masked by duplicate path) |
| L1 | Confirmed |
| NEW-01 | New (Medium) |

Totals: confirmed 2, corrected 2, invalidated 0, new 1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 | High | OPEN | `events.ts:1183-1198` passes only `assetIds`; `infrastructure-assets.ts:1264-1274` then skips the field filter and applies full regional damage to every structure, while assets do use the swath (`:1304-1314`). |
| M1 | Medium | BY-DESIGN lat.md/weather.md:13-15 | `CALIBRATED_EXTREMES` (`calibrated-weather.ts:315-399`) is published metadata; live-hazard enforcement is documented opt-in and `extremeEnabled` has only the heat-dome engine caller (`events.ts:655`) plus the outlook (`tools/registry/events.ts:130`). |
| M2 | Low | DEFERRED NEW-01 | The targeted fire write (`events.ts:1055-1063`) has no storm stamp, but the general loop stamps it today through `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:113-119,1281-1287`); fix NEW-01 and add the stamp in the same change. |
| L1 | Low | BY-DESIGN machinery.ts:535-547 | `applyStructureConditionWrite` already recomputes `resaleValueCents` from the full-condition basis; the stale claim is contradicted, no code change. |
| NEW-01 | Medium | OPEN | `fire` is in `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:113-119`), so the targeted 25-point burn (`events.ts:992-1003,1055-1063`) is followed by the farm-wide severity x 40 loop (`:1183-1198`). |
<!-- closure-pass:end -->
