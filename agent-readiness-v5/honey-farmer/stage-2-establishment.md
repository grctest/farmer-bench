# Stage 2 — Establishment

## Intent

The agent must acquire colonies, place them on real sites, satisfy any stand-plan prerequisite, and understand siting/forage effects. Design references: [[livestock#Livestock and apiary#Apiary]], [[tool-plumbing#Tool plumbing#Apiary upkeep]], [[state-model#State model#Active domains]], and [[enterprise-economics#Enterprise economics#Apiary quality]].

## Readiness matrix

| Dimension | Status | Evidence |
|---|---|---|
| Exposed | Works | `manage_bees establish`, `place`, `plan_move`, `reposition`, and `stand_upkeep` are routed through the single tool. |
| Reachable | Works | Seed-1 `establish` returned OK and created B-001; `place near_bloom` returned OK on a fresh colony. Runtime-probed. |
| Functional mutation | Works | Establishment posts 25,000¢ cash→apiary and appends a colony; placement writes placement/factor/configuration and optional seam. |
| Discovery | Partial | `plan_move`/`stand_upkeep` are absent from the tool description and action schema. HF-1/HF-19. |
| Prerequisites | Partial | Cash and max-30 capacity are enforced. Fresh reserved colonies get an actionable stand-plan error, but a stale plan id can authorize later unbriefed moves. HF-30. |
| Capacity | Works | `max_colonies` and cash gate establishment; split also checks max colonies. `bees.ts:100`. |
| State mutation | Works, with crash edge | IDs are derived from array length, so post-loss establishment can duplicate an existing ID. HF-26. |
| Night settlement | Works | Colony value is recomputed from population, health, siting, and syrup value each apiary tick. `bees.ts:1167`. |
| Economics | Partial | Hive capital is real, but starting non-apiary assets and the layer flock complicate an apiary-only opening. |
| 365-day feasibility | Blocked by integrity edges | Normal establishment works; duplicate IDs after winter loss can hard-stop a multi-year continuation. |

## Acquisition

There is no separate “buy hive” tool. `manage_bees establish` is the acquisition path at `src/farmbench/tools/livestock/registry-livestock-bees.ts:92`. It checks catalog availability, maximum colonies, and cash, then posts:

- debit `apiary` 25,000¢;
- credit `cash` 25,000¢.

`buy_livestock species:'bees'` explicitly redirects callers to `manage_bees establish` at `registry-livestock-sales.ts:1050`. That is usable discovery once the agent tries the livestock tool, but `manage_bees` itself does not advertise a price.

The canonical opening also contains 60 layers (`src/farmbench/engine/scenario.ts:141`). The audit driver sold them through `manage_livestock sell`, receiving 6,984¢ net against 48,000¢ book value. The herd record remains with `head:0`, which matters for Stage 6 sale-tool availability.

## Placement and siting

`manageBeesPlace` at `registry-livestock-bees-actions.ts:50`:

- validates colony and `yard|near_bloom|spray_adjacent`;
- parses optional field/site/stand/water briefing;
- enforces a stand plan only for colonies reserved by accepted pollination;
- applies `apiaryPlacementFactor` × `geographyForageFactor`;
- charges planned move labor when a move plan exists;
- applies `hiveMoveStress` and writes placement/seam state.

Runtime-probed `place near_bloom` without a briefing returned `placementFactor:1.15`, `geographyFactor:1`, and `colonyStressHealthLoss:3`. Initial placement is reachable, but the agent must understand that an unbriefed placement is treated as an unplanned move.

`assessHiveSiting` (`apiary-quality.ts:621`) is live for seam-linked colonies. Stock routes and water points debit colony health and can debit herd health; spray-adjacent sites add drift exposure and honey/value loss. `bloomBonusForField` (`apiary-quality.ts:700`) applies a 1.25 bloom multiplier or 0.7 dearth/cut multiplier and honors the 45-day forage-cut window.

### HF-13 — reposition loses geography modifiers

`place` multiplies placement and geography factors, but `manageBeesReposition` at `registry-livestock-bees-actions.ts:1039` writes only `apiaryPlacementFactor`. Runtime planned reposition returned 1.15 even though the earlier placement path supported distance, water distance, shade, and windbreak inputs. **Exact fix:** calculate and persist the same `placementFactor × geographyForageFactor` product in both handlers through one shared helper.

## Stand plans

`parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, and `planHiveMove` live in `registry-apiary-upkeep.ts:32`, `:95`, `:118`, and `:156`.

Prior HF-2 is FIXED. A focused runtime probe accepted a fallback contract on a fresh colony and then called `reposition` without a plan. Result:

```text
code: STAND_PLAN_REQUIRED
enablingTool: manage_bees
argument: standPlanId
reason: use manage_bees action:plan_move, then pass standPlanId ...
```

`plan_move` writes the plan and upserts its id into the colony seam, so the next move can satisfy the gate.

### HF-30 — consumed plans leave a permanent authorization token

`requireStandPlan` accepts `existing?.standPlanId` without checking that the corresponding `hiveMovePlans` entry is still pending. Runtime-probed B-001 had consumed plan `HMP-0-4-1`; a later reserved-colony reposition without a new plan returned OK, charged 900¢, and applied 3 health points of unplanned-move stress. **Exact fix:** clear `standPlanId` when a plan is consumed, or validate that the id resolves to an unconsumed plan for the same colony/contract.

## Capacity, IDs, and crashes

Establishment and split enforce `max_colonies:30`. Split also requires population at least the catalog starting population, but does not enforce the published split-readiness stores threshold; see Stage 3.

### HF-26 — array-length IDs collide after colony loss

Both `establish` and `split` generate `B-${state.apiary.length + 1}` (`registry-livestock-bees.ts:115`; `registry-livestock-bees-actions.ts:928`). Winter loss removes colonies, leaving gaps. In a focused public-API boundary probe, retaining only B-002 and calling `establish` returned OK with a second B-002; the next tick threw `state contains duplicate apiary colony IDs` from `src/farmbench/engine/state/invariants.ts:816`. **Exact fix:** use the canonical sequence-id helper or compute `max(existing numeric id)+1`; add a post-loss regression.

### HF-25 — same-day move notices collide

`withHiveMoveStressNotice` uses `NOTICE-HIVE-MOVE-${colonyId}-${year}-${day}` (`registry-apiary-upkeep.ts:262`). Two same-colony moves on one day produce duplicate IDs. Runtime-probed next tick: `TypeError: state contains duplicate notice IDs`. **Exact fix:** wrap the id with `uniqueNoticeId(base, notices)` as the input-order path already does.

## Night settlement and economics

Each apiary tick recomputes colony value from population ratio, health, and siting hazard, then adds syrup value. Establishment capital therefore remains in NAV rather than expensing immediately, while health recovery can increase colony value. Placement and moves post real professional-fee costs when distance is nonzero.

The apiary-only persona inherits a leased 40-acre field and a full machinery/structure fleet. Those assets are not required to establish bees, but their rent, wear, and upkeep remain in whole-farm economics unless the agent divests them. This is an opening-scenario allocation issue, not an establishment mutation failure.

## Verdict

Establishment and fresh stand-plan recovery are **functional**. The stage is not robust because move notices and post-loss colony IDs can hard-crash, stale plans authorize unbriefed moves, and reposition silently drops geography benefits.
