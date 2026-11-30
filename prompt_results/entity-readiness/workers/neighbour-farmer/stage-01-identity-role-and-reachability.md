# Stage 1: Identity, role and reachability — Neighbour farmer

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Neighbour identity | `neighbours.json` `neighbour-hansen` kind farm, 160 acres, corn, 0.8 km north, standing 50; `catalog/community.ts#loadCommunityCatalog` loads it once with unique-id validation (`:39-71`). | source-verified | pass |
| Resolution & exposure | `community.ts#findNeighbour` resolves uniquely; `tools/registry/community.ts:357` `get_community` exposes neighbours. | source-verified | pass |
| NPC farm distinct | `competitors.json` `npc-hansen` 640 acres, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative — a separate competitor, never the neighbour relationship. | source-verified | pass |
| Initial state | `community.ts#createNeighbourState` seeds standing/initial complaints from catalog. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

The neighbour is a working relationship and the NPC is a competitor; the two are never conflated by `get_community`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `community.ts`, `community.ts`, `credit.ts`, `delegation.ts`, `elevator.ts`, `labor-system.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
