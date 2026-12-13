# Stage 3 - Stocking and care

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `stock_fish_pond`, `manage_fish_pond` (`care` default, `aerate`,
`treat`, `repair`). Engine: `stockFishPond` (1202-1281),
`careForFishPond` (1449-1528), `aerateFishPond` (557-616),
`treatFishPond` (619-679), `repairFishPond` (687-760).

## Evidence matrix

| Gate | Result | Action | Gate / mutation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `stock_fish_pond` | one entry, domain `livestock`, phase `M/A/E` | `crop-animal-expansion.ts:548-578` | source-verified |
| Exposed | Pass | `manage_fish_pond` | one entry, phase `M/A/E`; action maps `aerate`/`treat`/`repair`, anything else is `care` | `crop-animal-expansion.ts:737-806` | source-verified |
| Reachable | Pass | stocking | pond must exist, be unstocked (`ALREADY_STOCKED`), in season (`OUT_OF_SEASON`, enabling `get_lifecycle_chain`) | `animal-enterprises.ts:1211-1221` | source-verified |
| Reachable | Pass | quantity | positive safe integer (`INVALID_QUANTITY`); per-acre cap `floor(acres x 500)` (`FINGERLING_CAP_EXCEEDED`) | `animal-enterprises.ts:1222-1232`; `MAX_FINGERLINGS_PER_ACRE = 500` (137) | source-verified |
| Reachable | Pass | cash | cost `fingerlings x (200 + 100)` cents; `INSUFFICIENT_FUNDS` names `borrow_operating_line` | `animal-enterprises.ts:1233-1241`; `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100` (54-55) | source-verified |
| Executed | Pass | stocking | posts `livestock` debit / `cash` credit, sets fingerlings, stocked stamps, growth 0, health 100, survival 100, care stamps, ration `plan` | `animal-enterprises.ts:1242-1280` | source-verified |
| Effective | Pass | one-time stocking | a second stock is refused while fingerlings is set; harvest clears it so a second cycle can stock again | `animal-enterprises.ts:1212-1214,1383-1444` | source-verified |
| Reachable | Pass | care | stocked pond required (`POND_NOT_STOCKED`); one visit per pond-day (`ALREADY_CARED`); requires an available worker, else `WORKER_UNAVAILABLE` with `enablingTool: hire_worker` | `animal-enterprises.ts:1455-1478` | source-verified |
| Executed | Pass | care | health +10 (cap 100), care stamp, ration recorded, posts 500-cent `feed` debit / `cash` credit, emits `POND_CARE` notice | `animal-enterprises.ts:1479-1527`; `POND_CARE_COST_CENTS = 500` | source-verified |
| Reachable | Pass | aerate / treat | stocked pond, once per day (`ALREADY_AERATED` / `ALREADY_TREATED`), worker required; 800 c fuel / 1,200 c veterinary posted | `animal-enterprises.ts:557-679` | source-verified |
| Effective | Pass | aerate / treat | oxygen +30 capped 100; disease -50 and health +5 | `animal-enterprises.ts:588-592,650-655` | source-verified |
| Reachable | Pass | repair | pond structure must exist, condition below 100 (`NOTHING_TO_REPAIR`), cash for `400 x points` (`INSUFFICIENT_FUNDS` names `borrow_operating_line`) | `animal-enterprises.ts:687-723` | source-verified |
| Effective | Pass | repair | restores the structures[] condition and the pond `conditionPct` together so NAV write-down and repair reconcile | `animal-enterprises.ts:724-757` | source-verified |
| Observable | Pass | recovery | each refusal is a specific code with no mutation; success data names the pond | `crop-animal-expansion.ts:754-804` | source-verified |

## Notes

- Care, aeration and treatment require a hired worker: the handler looks in
  `state.labour.workers` and does not fall back to the owner (unlike bee
  chores, which fall back to owner wellbeing). The opening farm is owner-only,
  so a fish farmer must `hire_worker` first; the rejection names that tool, so
  this is friction, not a blocker.
- Stocking does not clear every per-cycle field (see AQ-04).
- No action was executed.
