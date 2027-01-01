# NPC willow — competitor entity audit (FarmBench)

Source-first audit of the catalog competitor `npc-willow` ("Willow Creek Forage Farm") under
`prompts/plan-prompt/competitor-04-npc-willow.md`. Re-derived from the current `src/` and
`lat.md/` tree on 2026-12-28. No `bun test`, full check chain, or live model provider was run.

## Verdict

**Fully functional** (updated 2026-12-31 after implementation)

- **Technical support:** the entity is exposed, reachable, ticked, observable and persisted on the
  production paths. Every contractor and NAV surface now quotes one arena-adjusted capacity, the
  annual NAV return band is published on `get_competitors`, `npc-willow`'s own elevator share
  reconciles through the per-owner allocation, the shared clearing projection is published on both
  `get_shared_market` and `get_competitors`, its parcel fits its declared acreage, and the
  crop-only/beekeeper split is explicitly documented.
- **Economic result:** real and marginal. Its 10% contractor row moves the NPC contractor share,
  its own elevator allocation is positive and reconciles to the capped pool, and its crop supply
  feeds the realised market-basis pressure. Its apiary/pollination premise is not modelled because
  the row is crop-only by design; apiary pressure belongs to the separate `neighbour-apiary`
  community entity.
- **Implementation:** all eight original findings (F-01 to F-08) are implemented and verified by
  targeted tests run on 2026-12-31 (see `findings-and-fixes.md` "Implementation status" and
  `verification.md`). No open defects remain.

### Original audit verdict (2026-12-28, retained for continuity)

**Partially functional**

- **Technical support:** the entity is exposed, reachable, ticked, observable and persisted on the
  production paths; two published read surfaces are inconsistent with the booking gate (the arena
  share is dropped on `get_shared_market.contractorCapacity`, and the annual NAV return band is
  never published), and the elevator pool cap makes `npc-willow`'s own 500 booked units marginal.
- **Economic result:** small but real elsewhere (its 10% contractor row moves the NPC contractor
  share by ~2.2 pp), but **zero marginal pooled elevator occupancy** from its own booking because
  the other three competitors already saturate the farm-reserved cap (4000/5000 units), and its
  declared apiary/pollination channel does not exist (the row is crop-only: alfalfa, canola).
  Runtime behaviour was **not re-probed**.

## Fixed audit frame

- Seed: not probed. Source reads are seed-agnostic; determinism claims are source- and
  committed-artifact-derived only.
- Ruleset: `realism_v1` (engine default; no overrides read).
- Opening scenario: default `createRun` opening (arena attached at run open from the catalog).
- Horizon: default 365-day / 4-phase clock (`CANONICAL_SYSTEM_ORDER`, 1,460 ticks).
- Competitor class: scripted actor. `src/farmbench/engine/competitor-arena.ts` never reads live
  farm state; it reads the shared run seed once at arena creation and the public market prices and
  completed clock per day.

## Evidence classes

- `source-verified` — re-read in the current tree in this pass.
- `committed-artifact` — tests and constants committed in the repo, not executed in this pass.
- `runtime-probed` — none. No fixed-seed dispatcher probe was run (operator authorization not
  provided).
- `historical` — the earlier report(s) in this folder and the "resolved" notes in the prompt.

## Stage results

| # | Stage | Result | Evidence |
|---|---|---|---|
| 1 | Catalog identity | functional, with premise defects (no apiary enterprise; 160-acre parcel vs 60 declared acres) | source-verified |
| 2 | Seeded opening | functional | source-verified + committed-artifact |
| 3 | Tick advancement | functional (idempotent, year-boundary-safe) | source-verified + committed-artifact |
| 4 | Shared contention | **partially functional** (contractor share real; elevator marginal 0; apiary absent; one read surface drops the arena share) | source-verified + committed-artifact |
| 5 | Reporting | **partially functional** (relative rank present & isolated; NAV band not disclosed; opening NAV adjustment inconsistency) | source-verified |

## Findings (summary)

- **F-01 High** — `get_shared_market.contractorCapacity` omits the NPC arena share.
- **F-02 Medium** — the annual NAV return band is defined but never disclosed.
- **F-03 Medium** — npc-willow's own 500 elevator units are absorbed by the pooled cap.
- **F-04 Medium** — the prompt's apiary/pollination premise is not modelled for this row.
- **F-05 Low** — opening NAV carries the arena adjustment in tools but not in `scoreFarmRun`.
- **F-06 Low** — `lat.md/tool-catalog.md` claims `get_shared_market` publishes the clearing price.
- **F-07 Low** — `npc-willow` (60 ac) resolves its starting parcel to 160 ac like the other rows.
- **F-08 Low** — the `neighbour` `BoardSource` guard has no production producer.

All eight findings above were implemented and verified on 2026-12-31; see
"Implementation status" in [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

Full detail and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
Anchor and reference resolution: [verification.md](verification.md).

## Document index

- [stage-01-catalog-identity.md](stage-01-catalog-identity.md)
- [stage-02-seeded-opening.md](stage-02-seeded-opening.md)
- [stage-03-tick-advancement.md](stage-03-tick-advancement.md)
- [stage-04-shared-contention.md](stage-04-shared-contention.md)
- [stage-05-reporting.md](stage-05-reporting.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Retracted prior findings

The previous report in this folder raised two Medium findings that are **not defects** and are
retracted here:

- ``src/farmbench/tools/registry/advanced-systems.ts#get_competitors`` — `get_competitors` is a
  tool name, not an exported TS symbol; it is registered in `advancedSystemsToolEntries` and
  invoked through the tool object.
- ``src/farmbench/engine/competitor-arena.ts#elevatorSlots`` — this is a module-private helper by
  design; its output is published through `createCompetitorArenaState`/`advanceCompetitorArenaState`
  and `competitorArenaSummary`. Being unexported is not a defect.
