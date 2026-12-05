# Stage 1 — Opening

Claim class: source-verified (no runtime probe).

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_competitors` (`tools/registry/advanced-systems.ts:2399-2534`, order 112) in `advancedSystemsToolEntries` → `TOOL_REGISTRY`; `get_elevator_slots` (`tools/registry/foundation.ts:191`, alias at :1171) |
| Reachable | Pass | `createRun` stamps arena when catalog has competitors: `engine/facade.ts:197-205` calls `createCompetitorArenaState(catalog.competitors, options.seed)` |
| Executed | Pass | `competitorOpeningEconomics` (`engine/competitor-arena.ts:57-79`): NAV ±2% jitter, standing 50±5, cash 12% aggressive / 22% else; `competitorState:81-101`; `createCompetitorArenaState:153-169` (throws on empty seed) |
| Effective | Pass | Rows carry `contractorCapacityPct` from catalog (`catalog/.../competitors.json`: 35/20/55/10); `competitorBookedUnits:34-38` = pct × 5,000/100 |
| Observable | Pass | `competitorArenaSummary` (`competitor-arena.ts:193-256`) via `get_competitors`, observe elevator slice (`engine/observe-views.ts:1419-1454`), `npcContractorCapacityPct` (`observe-views.ts:3972`) |
| Settled/durable | Pass (source) | Arena in persisted `FarmState.competitors`; invariants `engine/state/invariants-advanced-systems.ts:649` (percent bounds) |
| Repeatable | Pass (source) | New run → new `createCompetitorArenaState` from same seed/catalog; no cross-run store |

## Trace

Registry: `advancedSystemsToolEntries` spread in `tools/registry.ts` → `availableToolsForState` (phase `*`, `get_competitors` readOnly) → `validateToolArgs` (no required args) → handler builds runner-shaped `CompetitorArena` adapter from `state.competitors` + catalog behaviours (`advanced-systems.ts:2417-2440`) → engine state mutated only at open (`facade.ts:200`) → scheduler/Night: none (opening write) → observation: `get_competitors`/`get_elevator_slots` + observe views → ledger/NAV: NPC NAV is not farm NAV; farm NAV gets occupancy adjustment (`engine/scoring.ts:992-1008`, applied :1059-1081).

Opening arithmetic (source-derived): pct sum 35+20+55+10=120; `elevatorSlots` caps total booked at 5,000 (`competitor-arena.ts:121-124`), so the shared elevator opens fully booked every slot day — see findings F109-03.
