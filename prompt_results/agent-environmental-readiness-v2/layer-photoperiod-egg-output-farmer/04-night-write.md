# Night write — how the nightly egg lot is actually posted

## Scope

Does `advanceLayerProgramNight` post the egg lot once, with shell quality from
feed and health?

Clarification (finding 7): the intended seam is per-tick accrual into
`herd.productUnits` plus an explicit collect action that mints the saleable
lot. `advanceLayerProgramNight` is the phase/molt clock; shell quality now
follows the live health/feed state in the livestock tick.

Source: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (line 847),
`src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (line 562),
`src/farmbench/engine/livestock.ts#updateLivestock` (productUnits, line 318),
`src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (line 281, the
`collect_eggs` branch at line 360) and `#floorEggNightPatch` (line 870),
`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`
(line 1200), `#eggLotGrade` (line 1163),
`src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`
(line 265).
Docs: `lat.md/livestock.md#Poultry lifecycle and hatchery`,
`lat.md/livestock-systems.md#Species-specific husbandry` (floor eggs).

## What the code actually does (`runtime-probed`)

Probe `probes/probe-night-write.seed1.ts` (seed 1):

- **`advanceLayerProgramNight` does not post an egg lot.** Starting with 0 egg
  lots and 0 product units, calling it at a Night clock leaves inventory at 4,
  egg lots at 0, and product units at 0.
- **Production accrues per tick into `herd.productUnits`.** One ticked day at
  14 h produced 38.69 units (the nightly/quarter-tick accrual in
  `productUnitsPerHead` -> `updateLivestock`).
- **The egg lot is posted by collection, not by the night pass.**
  `manage_livestock action=collect product=eggs` on day 2 morning created exactly
  one lot:
  - `id: LIV-H-001-0-2-morning-23`, `productId: eggs`, `quantity: 38`,
    `unit: egg`, `valueCents: 1013`, `grade: A`,
    `storageQuality: { storedYearIndex: 0, storedDay: 2 }`,
    `origin: { herdId: H-001, day: 2, yearIndex: 0 }`.
  - Product units dropped 38.69 → 0.69, cash delta 0 c (the value is booked
    into inventory, then reaches cash via `sell_product` or NAV).
  - A repeat collect in the same tick returns `INSUFFICIENT_INVENTORY` and
    still leaves 1 egg lot (no double post).
- **Grade moves with shell quality.** Forcing a lot with `shellQualityPct: 70`
  produced `grade: "B"`; at 100 the lot is `grade: "A"` (housing range can
  produce `free-range A`).
- **Shell quality is not derived from feed or health.** After starving a flock
  for a day (health dropped to 2, feed reserve 0), `shellQualityPct` stayed
  100. Grepping `shellQualityPct` across `src/` shows it is only written by
  `startForcedMolt` (−6), `advanceLayerProgramNight` recovery (+4/night, capped
  100) and batch merge; nowhere does feed sufficiency or health feed it.
- Uncollected eggs age through `advanceSpeciesChoresNight` /
  `floorEggNightPatch`: broken/contamination shares subtract from
  `productUnits`, so a night pass can reduce the collectable pool but never
  creates or credits a lot.

## What is broken or missing

1. **Shell quality is not wired to feed or health (`Medium`, finding 4).** The
   stage asks for shell quality from feed and health; only molt moves it. The
   hint "shell quality ... from feed and health" in the prompt is not
   implemented in the codebase.
2. **The stage premise names the wrong function (`Info`, finding 7).**
   `advanceLayerProgramNight` is a phase/molt clock, not the night write. The
   real chain is per-tick accrual (`productUnitsPerHead`) and a collect action
   that posts the lot; if an agent relies on a night auto-post it will never
   see an egg lot. (Automation can collect via `autoEggCollection` in
   `src/farmbench/engine/automation-effects.ts`, but only if a collector asset is
   installed.)
3. **`perform_species_chore` description is stale (`Low`, finding 6).**
   `src/farmbench/tools/registry/species-husbandry.ts` line 48 says
   `collect_eggs (counting only, no saleable lot)`, but the handler at
   `src/farmbench/engine/species-husbandry.ts:423-436` posts a real egg lot.

## Verdict

**The lot write is single-shot and settles, but via the collect action rather
than the named night pass, and shell quality is molt-only.** Fix the shell
quality source and align the documentation/description with the actual writer.
