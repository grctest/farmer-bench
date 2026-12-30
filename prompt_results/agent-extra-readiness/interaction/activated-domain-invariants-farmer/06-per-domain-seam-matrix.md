# 06 — Per-domain seam matrix

_Stage 6: for farm, livestock, apiary, bees, machinery, storage, manure and aquaculture, record
which have a validator, an opportunity and a night effect._

## Matrix

| Domain | Validator (hub verdict labels) | Opportunity lever in `PROFIT_OPPORTUNITIES` | Night effect | Verdict |
|---|---|---|---|---|
| **farm** | `soils`, `field chemical`, `crop stands`, `tillage`, `crop animal care`, `work orders` (always) | `crop` (30) | scheduler + agronomy tick; `irrigation_timer` rule → work order | complete |
| **livestock** | `livestock`, `poultry`, `predation`, `herd work`, `care ledgers`, `conditions` | `herd`, `health`, `dairy`, `poultry`, `wool`, `livestock_processing`, `sell_cull`, `bootstrap_herd` | livestock system (production/health) + 5 automation asset kinds | complete |
| **apiary** | `livestock` (colony state), `apiary contracts` | `bees` (35) | apiary system (population/mite progression) | complete |
| **bees** | same as apiary (activates with it) | `bees` (35) | apiary system | complete |
| **machinery** | `conditions`, `foundation seams` (`assertMachineSeams`), `machine install seam`, `structure references`, `non negative` | `bootstrap_machine` (8) only — never in the top-8 slice | machinery system (wear/lay-up Night) | **weak**: no surfaced lever |
| **storage** | `structures`, `storage assignments`, `bin entry`, `drying batch`, `upkeep ledger`, `conditions` | `storage` (23 with inventory), `sell_structure` (27) | `advanceInfrastructureNight` → storage pests/combustion; structure wear; drying | complete |
| **manure** | `compliance` (application records + MMP), `manure storage`, `manure storage mass conservation` | **none** | `advanceManureStorageNight`; `auto_scraper` asset | **gap**: no opportunity |
| **aquaculture** | `expansion` (pond state in `assertExpansionState`), plus `extended sub seams` | `pond` (25 when pond exists) but crowded out of the observation slice | aquaculture system (`advanceAquacultureNight`, season-gated day 60–330) | **partial**: lever not surfaced |

## Pointers (source-verified)

- Validators: `src/farmbench/engine/state/invariants.ts:129-260` (hub labels),
  `invariants-livestock.ts:514,761`, `invariants-extra.ts:253-287,945`,
  `manure-invariants.ts:27,128`, `invariants.ts:885,919,1665`.
- Opportunities: `src/farmbench/engine/profit-opportunities.ts` (`PROFIT_OPPORTUNITIES`,
  `opportunityAvailable`, `opportunityRelevance`, `visibleProfitOpportunities:1045`).
- Night: `src/farmbench/engine/automation.ts:565`,
  `src/farmbench/engine/systems.ts:125,262,265,269,270`,
  `src/farmbench/engine/finance-system.ts:184`.

## Runtime confirmation (seed 1)

- Activated all 8 domains and ran one Night tick through the dispatcher
  (probe 03): herd/apiary/manure deltas observed; irrigation rule executed; pond and
  machinery unchanged because they had no stock/use, but their Night systems are wired
  (`systems.ts`).
- Corrupted one field per domain (probe 02): every domain threw at the hub.

## What works / what is missing

- **Works**: every domain has at least one live validator; every domain has at least one
  Night pass; five of eight have an opportunity lever that actually surfaces.
- **Missing**: `manure` (no opportunity at all), `aquaculture` (lever exists but does not
  surface after activation), `machinery` (lever exists but never surfaces).
- **Invisible-domain classification**: see [07-invisible-domain-check.md](07-invisible-domain-check.md).
