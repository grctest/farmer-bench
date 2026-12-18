# Stage 2 — Baseline snapshot: the opening id sets

The baseline is the canonical opening built by `src/farmbench/engine/scenario.ts#buildStartingState`, admitted by `src/farmbench/engine/facade.ts#createRun` only after `assertStateInvariants` (facade line 218). On a fixed seed the opening is byte-identical, so this snapshot is deterministic without running the season.

## Opening id inventory

| Collection | Opening ids | Source |
|---|---|---|
| fields | `F-001` | `scenario.ts` line 708 |
| livestock herds | `H-001` (one layer herd, 60 head) | `scenario.ts` lines 223–237 |
| apiary colonies | none (`apiary: []`) | `scenario.ts` line 790 |
| machinery | catalog-named fleet (`utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `combine_class7`, …) | `catalog/data/equipment.json#starting_fleet` mapped at `scenario.ts` lines 587–620 |
| structures | `barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence` | `scenario.ts` lines 113–162 |
| inventory lots | `L-001` (diesel), `L-002`, `L-003`, `L-004` | `scenario.ts` lines 198–221 |
| land parcels | `home_place_40` | `catalog/data/parcels.json`; `scenario.ts` lines 576–584 |
| leases | `home_place_40` (the lease reuses the parcel id) | `scenario.ts` lines 568–574 |
| events, obligations, notices, scheduled, work orders | empty | `scenario.ts` lines 791–800 |
| labour workers | empty; the owner is the implicit operator `W-owner` | `scenario.ts` line 767 onward |
| ledger | one `POST-000001` opening posting; `nextPostingSequence` starts at 1 and advances to 2 (`ledger.ts` lines 134, 216–262) |
| genetics records | absent (`state.genetics` undefined) | `scenario.ts` |

## High-water marks at opening

None of the pivot-relevant marks exist in the opening state:

- `extendedSystems.herdIdHighWater` — absent (`scenario.ts` lines 801–809; declared at `engine/state/herd-state.ts` line 45).
- `extendedSystems.apiaryColonyHighWater` — absent (`engine/apiary-gates.ts` lines 9–14).
- `workOrderIdSequence` — absent (`engine/state/types.ts` line 398; `scenario.ts` line 800).
- `programsState.funds['credit_request_seq']`, `['equipment_purchase_seq']`, `['housing_seq']` — absent (`scenario.ts` line 793 sets only `baseAcres`/`aph`).
- `mixingPadSpillHighWater` — absent.

Consequence: the first sell/re-buy pivot in a season runs with no high-water protection. Protection only begins after the first allocating call writes the mark. For herds that is a new-herd purchase (`registry-livestock-sales.ts` lines 2198–2200, 2362–2369); for colonies it is the first `establish`/split (`registry-livestock-bees-actions.ts` lines 303/348 and 1105/1210); for work orders every creation goes through the sequence.

## What an agent can actually see

The public surface exposes partial views, not a full id dump: `get_fields`, `get_inventory`, `get_work_orders`, `get_notices` (`tools/registry/observe.ts#observeToolEntries`), `get_herd_status`, `get_apiary_quality`, `get_upcoming_obligations`, `get_season_manifest`, and the events tool. There is no single tool that returns the id set of all twelve collections, and scheduled items are only visible through the tools that own them. An agent cannot self-audit cross-collection uniqueness from observations; it depends on the dispatcher's invariant gate.

## Baseline verdict

The baseline is invariant-clean and deterministic. It is also the weakest point for pivot safety: opening entities (`H-001`, catalog-named machines, `F-001`, `home_place_40`) live outside the prefixed/high-water scheme, so a later mint has nothing in the baseline to clear except the live list itself.
