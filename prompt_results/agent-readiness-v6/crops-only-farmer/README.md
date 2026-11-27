# Strictly crops-only farmer — audit index

**Persona:** AI agent that plants, tends, harvests, stores, hauls and sells crops only — never buys livestock, hires out animals, or uses bee/orchard/animal tools.
**Verdict:** Partially functional. Work-order creation → activation/queue → scheduler → completion → graded lot → engine-priced sale is wired source-first; discovery of activation conditions and several advisory seams remain, and no runtime probe was authorized.

## Evidence posture

- Source-verified by direct reads of non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider or dispatcher probe was run (no explicit operator authorization). Runtime: **not re-probed**.
- Recorded persona parameters (no evidence derived from them): `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days.
- `lat.md/navigation.md` was unreadable (filesystem I/O error); see `verification.md`.
- Note: an older design section (`lat.md/agent-readiness.md#Strictly crops-only farmer`) calls the proposed-order seed charge a blocker; current source shows `maybeActivateCropWorkOrder` binds/queues and `isBoundWorkOrder` gates seed consumption. This audit records the current source, not the stale claim.

## Stage documents

1. [Orientation](stage-1-orientation.md) — field status, crop guide, observation, action capacity.
2. [Acquisition](stage-2-acquisition.md) — inputs, market, supplier shocks, deposits, delivery.
3. [Work orders](stage-3-work-orders.md) — proposal → activate/queue → scheduler → completion; scouting/soil-test exceptions.
4. [Tending](stage-4-tending.md) — spray/fertilize/lime/irrigate, label/REI, water ops, tillage, rotation.
5. [Harvest and storage](stage-5-harvest-and-storage.md) — grade/moisture/dockage, drying, bins, lots.
6. [Marketing](stage-6-marketing.md) — `sell_spot`, elevator, contracts, freight, collections.
7. [Profit](stage-7-profit.md) — 365-day reconciliation, repeatability, invariants.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — registered tools, real work-order mutations, engine-authoritative settlement; some activation discovery and zone/standard comparability caveats. |
| Economic viability | Not proven for a crops-only persona; reference is unprofitable on seed 1 (committed artifact). |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| CRO-01 | High | Crops-only economics unproven; published reference is mixed and seed-1-unprofitable. |
| CRO-02 | Medium | `scheduleHaulBooking` is a helper, not a registered tool; agents must use `sell_spot` with `scheduleHaul:true` — the discovery hint is not in the tool name. |
| CRO-03 | Medium | Realism-zone behavior and standard comparability are separate code paths; a crops-only agent on `standard` cannot use per-zone VRI/zone slicing. |
