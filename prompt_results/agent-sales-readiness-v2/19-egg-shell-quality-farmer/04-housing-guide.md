# Stage 4 — Housing guide: do `HOUSING_GUIDE_MATRIX` and `eggPremiumMultiplierFor` have live callers?

## What the docs promise

[[lat.md/community-welfare.md#Community and welfare#Housing and pasture]]
says the matrix "encodes the live trade-off: free-range feeds at 1.08× with a
1.12× egg premium and 20 welfare points, pasture at 0.9× with 0.008/365 daily
disease mortality, and confinement at 1× with 2 cents/head/day housing cost, no
predation and only 12 welfare points" (community-welfare.md:61-63).
[[lat.md/livestock.md#Livestock and apiary#Herds]] says overstocking is visible
in more than one readout and the cap cannot be raised through a tool argument
(livestock.md:17).

## Live callers of `HOUSING_GUIDE_MATRIX`

`HOUSING_GUIDE_MATRIX` is defined at
`src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` (housing.ts:188-285).
All consumers found in `src/`:

| Consumer | Site | Live? |
|---|---|---|
| `livestock-welfare.ts#herdWelfare` reads `welfareHousingPoints` | livestock-welfare.ts:109-119 | Yes — feeds `welfarePremiumMultiplier` (82-90) and the egg sale welfare stage (`registry-livestock-sales.ts:1228`) |
| `housing.ts#housingFacilityDefaults` reads bunk/trough/creep defaults | housing.ts:171-180, called at livestock-welfare.ts:123-138 | Yes — welfare facility score |
| `housing.ts#getHousingGuide` | housing.ts:288-296 | Yes — read by `get_herd_guide` (housing.ts:1080-1087) and `get_herd_status` (foundation.ts:397, 502-503) |
| `housing.ts#eggPremiumMultiplierFor` reads `eggPremiumMultiplier` | housing.ts:299-301 | Yes — `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:313-327`, called at 737-740, applied at 1230) and `grazing.ts:135` |
| `livestock-welfare.ts#herdWelfare` (above) | | |

Fields with **no consumer anywhere in `src/`** (grep for
`.feedMultiplier`, `.housingCostCentsPerHeadDay`,
`.predationTakeSharePerNight`, `.nightHealthBonus`,
`.diseaseMortalityPerDay` returns nothing):

- `feedMultiplier` (housing.ts:142, rows 195/211/227/243/259/275)
- `diseaseMortalityPerDay` (housing.ts:136, rows 192/208/224/240/256/272)
- `predationTakeSharePerNight` (housing.ts:138, rows 193/209/225/241/257/273)
- `nightHealthBonus` (housing.ts:140, rows 194/210/226/242/258/274)
- `housingCostCentsPerHeadDay` (housing.ts:146, rows 197/213/229/245/261/277)

The live tick uses separate constants instead:
`FOX_RAID_TAKE_SHARE` and `RANGE_HEALTH_BONUS` from
`src/farmbench/engine/housing-grazing.ts` (housing-grazing.ts:334-338) are read
by `applyFoxRaid` (`livestock-tick-helpers.ts:33-79`, fox gate at 42-50) and
the Night tick (`livestock-tick.ts:774-781`, 1302-1305). `RANGE_FEED_UPLIFT`
(`grazing.ts:133`) is read only by the test fixture at grazing.ts:1009. No
confinement housing cost is charged anywhere.

## The per-kind premium is not what is paid

`eggHousingPremiumMultiplier` (registry-livestock-sales.ts:313-327) does not
read the actual matrix row for the herd's housing kind. It collapses the kind
to the `herdHousingSeams(...).housing === 'range'` boolean (housing.ts:52-63)
and returns `eggPremiumMultiplierFor('freerange')` (1.12) for **any** range
seam, else `eggPremiumMultiplierFor('confinement')` (1.0).

Runtime probe (pure helper, fixed inputs):

- free-range housing → `1.12`
- **pasture housing → `1.12`** (matrix row `pasture.eggPremiumMultiplier` is 1,
  housing.ts:205-220, specifically 212)
- confinement → `1`

So guide compliance does pay, but it pays the wrong amount for pasture, and
the per-kind column is not the authority it is documented to be.

## Reachability of housing choice

- `create_housing` (`src/farmbench/tools/registry/housing.ts`, housing.ts:1089-1100,
  handler 258-399) creates any kind, including `freerange`, and posts **no
  ledger charge**.
- `move_herd` (housing.ts:1102-1111, handler 423-528) assigns the herd and sets
  `housing`/`shelterKind`.
- `--seed 1` probe: `create_housing {kind: freerange, capacityHead: 200}` →
  `OK` with `capacityHead: 100` (barn sq-ft cap, `HOUSING_SQ_FT_PER_HEAD` 20,
  infrastructure-assets.ts:141); `move_herd` → `OK`, `housing: range`,
  `shelterKind: open`; `get_herd_status` showed `welfareHousingPoints: 20`,
  `gradeLabel: free-range premium`.

Since switching is free, predator proofing costs 5,000 cents
(`manage_livestock action=microclimate`, registry-livestock-husbandry.ts:1249-1251),
and no range feed or housing cost is charged, free-range is close to dominant
for layers: +12% egg price, +welfare premium, lower disease risk
(`advanceHerdDisease` uses 0.4 housing risk for range,
livestock-systems.md:25), with only fox raids as a downside until proofed.

## Findings for this stage

- **F4 (Medium):** `eggHousingPremiumMultiplier` pays free-range's 1.12 to
  pasture housing (matrix says 1.0) by collapsing to a range boolean.
- **F5 (Medium):** five of the matrix's economic columns have no consumer, so
  the published trade-off is not the simulated one; confinement's
  cost/predation advantages and free-range's feed cost do not exist.
- **F14 (Low):** `HousingState.predatorProofed` (engine housing.ts:88) is
  validated (housing.ts:346-349) and written by `create_housing`
  (tools/registry/housing.ts:370-371) but never read; fox raids read
  `herd.predatorProofed` (livestock-tick-helpers.ts:42).

## Fixes

- F4: pass the actual `HousingKind` into a per-kind premium read (or restrict
  the 1.12 to `freerange`); make `pasture` return its published 1.0.
- F5: either wire the matrix columns into the livestock tick (feed ration,
  disease hazard, fox take, health bonus, daily housing cost) and delete the
  duplicate constants, or remove the columns and correct the guide docs.
- F14: read `housing.predatorProofed` in `applyFoxRaid` (or drop the field).
