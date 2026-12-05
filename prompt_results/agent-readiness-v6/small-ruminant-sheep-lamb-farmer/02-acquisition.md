# 2 Acquisition — Fully functional at source level (source-verified)

| Path | Evidence |
|---|---|
| `buy_livestock` species sheep / aliases, guardian_dog | `tools/livestock/livestock.ts:100` entry; `registry-livestock-sales.ts:buyLivestock` applies HERD_CAPACITY_CAPS incl. `guardian_dog: WORKING_DOG_CAP` (:1534); speciesId guardian_dog handling (:1781,:2092). Canonical sheep id; detailKindFor maps sheep/doe/goat→small_ruminant, guardian_dog/dog→working_dog (species-husbandry.ts:267) |
| Starter reserves | per lat tool-plumbing: every purchased head adds 3-day feed+water reserve, feed booked to inventory at nominal value |
| `order_input` feed / sheep-mineral | copper gate: sheep dosed from cattle mineral-mix refused — followups handler accepts `mineral-mix`/`sheep-mineral` with species check (`registry-livestock-followups.ts:625-643`), manage_livestock minerals path (`registry-livestock.ts:1033` forbidden-feed message) |
| `manage_pasture assign/status/cut` | `tools/registry/field-work.ts:1405`; pasture assignment gated by failed fences (failedInfrastructureKinds, lat) + rotation checks (stage 6) |
| `lease_pasture` | leases.ts:1166 (see land audit stage 4) — per-acre/per-AUM, materializes pasture field |
| Housing capacity | `housing.ts:checkHousingCapacity:533`; failed barn reduces usable capacity (lat) |

Unique herd ids: buy path allocates deterministic ids (sales handler);
cash gate INSUFFICIENT_FUNDS in buyLivestock. Age/weight defaults from
species catalogs/calibrated baselines (stage 7).
