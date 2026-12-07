# Stage 01 - Identity, catalog and discovery (sugar beet)

**Stage question:** Is `sugar_beet` a first-class catalog entity with a resolvable id, seed population, windows, root flag and contract/specialty memberships that are live prerequisites, and can an agent discover its window, stages and forecast?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Catalog row + memberships + discovery tools. |
| Reachable | Pass | source-verified | Discovery reads are phase `'*'`. |
| Executed | Pass | source-verified | Catalog loads through `findCropDefinition`. |
| Effective | Pass | source-verified | Root flag and contract set are consumed. |
| Observable & recoverable | Pass | source-verified | Guide exposes window/stages. |
| Settled & durable | N/A | - | Identity stage posts nothing. |
| Repeatable & economical | N/A | - | Static per-run data. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Catalog id `sugar_beet`, name `Sugar beets` | `src/farmbench/catalog/data/crops/sugar_beet.json:2-3` | source-verified | confirmed |
| In annual catalog id set | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified | confirmed |
| Specialty membership | `src/farmbench/catalog/crops.ts:218-232` `SPECIALTY_CROP_IDS` includes `sugar_beet` | source-verified | confirmed |
| Contract-discounted membership | `timing-curves.ts:1043` `CONTRACT_DISCOUNTED_CROPS`; alias `CONTRACT_GATED_CROPS` 1066 | source-verified | confirmed |
| Not strict-contract | `CONTRACT_SALE_STRICT_CROPS` = `potato`,`pumpkin` only (`timing-curves.ts:1069-1072`) | source-verified | confirmed |
| 55,000 seeds/ac | `sugar_beet.json:25-30`; `seed-populations.ts:83` | source-verified | confirmed |
| 0.65 final stand | `sugar_beet.json:31` `typical_final_stand_fraction: 0.65` | source-verified | confirmed |
| fs25 reference 34 L/ha | `sugar_beet.json:32-35` | source-verified | confirmed |
| GDD 4.4/30, 1,550 C-days, no vernalization | `sugar_beet.json:4-11`; stage bands `phenology.ts:805` | source-verified | confirmed |
| Prompt: "4 C GDD base" | catalog is `base_c: 4.4`; the 4 C is the soil gate (`timing-curves.ts:409-418`) | source-verified | **minor drift** |
| Planting Mar 25-Apr 30, optimum Apr 1-20 | `sugar_beet.json:12-34`; calibrated `timing-curves.ts:405-418` | source-verified | confirmed |
| Harvest Sep 20-Nov 15 | `sugar_beet.json:42-52` | source-verified | confirmed |
| Final planting day 130 | `timing-curves.ts:964` | source-verified | confirmed |
| Root flag | `sugar_beet.json:71-73` `flags:["root_crop"]` | source-verified | confirmed |
| Root handling profile 75% moisture, 10-30 d holding, frost protection note | `grain-handling.json` sugar_beet: 75/75 moisture, `short_term_holding_hours 240-720`, notes require frost protection | source-verified | confirmed |
| Yield 35 t/ac, price 4,800 c/t, N 150 | `sugar_beet.json:59-70,108` | source-verified | confirmed |
| Sugar-beet specialty programme terms | none - `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:684+`) has no `sugar_beet` entry | source-verified | **gap (SBT-04)** |

## End-to-end trace

1. **Tool** - `get_crop_guide` (`observability.ts:1633`), `get_field_status` (`observability.ts:460`).
2. **Schema/registration** - observe domain, phase `'*'`.
3. **Handler** - catalog projection; field-status row builder.
4. **Engine mutation** - none (read).
5. **Scheduler/Night** - none.
6. **Observation** - window, stages, forecast assumptions, sugar-beet quality projection (`observability.ts:952-965`).
7. **Ledger/NAV** - none.
8. **Invariants** - catalog parse validates flags/effects.

## Source-verified specifics

- `get_field_status` projects `sugarBeetQuality` from persisted field state (`observability.ts:952-965`), so sugar/tare/grade are visible before booking the lifter.
- Sugar beet is `root_crop` only (not `row_crop`), and has no pollination flag; the engine nonetheless has a `sugar_beet` pollination sensitivity row (`bees.ts:639`), a catalog/engine mismatch but neutral for a root crop.
- The standing fraction 0.65 gives a replant target of 35,750 plants/ac (`timing-curves.ts:575-583`).

## Gaps

- **SBT-04 (Low):** no sugar-beet programme paperwork/terms entry despite being described as coop-only; the cooperative contract flows through the `coop_contract` market channel rather than `SPECIALTY_PROGRAMME_TERMS`.
- Minor prompt drift on "4 C GDD base" (catalog base is 4.4 C; 4 C is the soil gate).
