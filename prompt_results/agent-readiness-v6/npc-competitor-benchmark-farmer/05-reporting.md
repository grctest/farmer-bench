# Stage 5 — Reporting and settlement

Is relative rank disclosed beside the farm and kept out of the official board
and fairness evidence? Does a second season start a fresh arena?

## Outcome

**Functional, with two Low gaps (source-verified).**

- Relative NAV is published by `get_competitors` beside the farm NAV, with the
  pooled-occupancy adjustment applied exactly as the scoring path applies it.
- Competitors never enter the official leaderboard: the board is built from
  attempt records only, and the board-tagging helpers refuse a mixed
  official/neighbour view.
- The validity relative-NAV helper (`relativeNavEvidence`) exists but has no
  production caller, so the "fairness evidence" boundary is trivially satisfied
  by omission (NPC-05, Low).
- Each new run (`createRun` / `createSession`) builds a fresh arena from the
  paid seed; the previous season's arena is not reused.

## Evidence matrix

| Field | Detail |
|---|---|
| Public tool / action | `get_competitors` (relativeNavRows, arena summary, shared capacity, shared market clearing, contractor capacity), `get_shared_market`, `get_elevator_slots` |
| Registration / availability predicate | `get_competitors` order 112, domain `competitors`, `phase: '*'`, `readOnly: true`; foundation tools order 136/137, same predicates |
| Handler | `advanced-systems.ts#competitorsTool` → `relativeNavRanking(computeNav(state).total, arena)`; `foundation.ts#sharedMarketReport`, `elevatorSlotReport` |
| Engine mutation | None (read-only tools); the scoring path writes the NAV adjustment into the result breakdown |
| Exact symbols | `runner/competitors.ts#relativeNavRanking` (alias `relativeNav`), `publicCompetitorRows`; `engine/competitor-arena.ts#competitorArenaSummary`, `npcCapacityNavAdjustmentForArena`, `npcCapacityOccupancyRatio`, `npcCapacityNavAdjustmentCents` (`scoring.ts` / `state/nav.ts`); `season/reports.ts#tagBoardRows`, `assertSingleBoardSource`, `joinBoardViews`; `validity/competitors.ts#relativeNavEvidence` |
| Scheduler / Night caller | None; read-only. The NAV adjustment is applied at `scoreFarmRun` settlement and in `navFor` reads |
| Persisted state and invariants | No report state; the arena persists in `FarmState` and is re-hashed with the run |
| Observation / alert | Observation `elevator` slice uses `competitorArenaSummary`; `npcContractorCapacityPct` is surfaced at `observe-views.ts` ~line 8523. Observation does not publish relative NAV, so no hidden-state leak into the observation stream. |
| Ledger / NAV settlement | `scoreFarmRun` (`scoring.ts`) applies `npcCapacityNavAdjustmentCents` once at terminal settlement (`openingAdjustment = 0`). On the shipped roster occupancy = 0.8 → 16 bps of terminal NAV deducted. `navFor` (holding/forced) applies the same formula, so observation and settlement agree. |
| Evidence class | `source-verified` |

## Relative-NAV check (source-verified)

1. `relativeNavRanking(farmNavCents, arena)` builds one row per competitor plus
   an explicit farm row, adds `npcCapacityNavAdjustmentForArena(arena, farmNavCents)`
   to the farm row only, sorts descending and assigns shared ranks for exact
   ties. It returns `relativeToFarmPct` per row.
2. `get_competitors` calls it with `computeNav(state).total` (the unadjusted
   holding mark); the same single adjustment is applied once, matching
   `navFor`. The result is reported as `relativeNavRows`; it is not written to
   any score, manifest or leaderboard field.
3. `validity/competitors.ts#relativeNavEvidence` returns the same ranking as
   evidence (`farmRank`, `competitorCount`, `beatingFarm`, `rows`) but has no
   caller outside tests — no fairness-evidence report consumes it.

## Official-board boundary (source-verified)

- `season/reports.ts#tagBoardRows` tags a board with `official`, `neighbour` or
  `audit`; `assertSingleBoardSource` throws `MIXED_BOARD_SOURCES` when rows from
  different boards are combined; `joinBoardViews` refuses to merge them.
- Official board rows come from `manifestsToResultRecords` of attempt manifests;
  no competitor row is ever a `RunResultRecord`. Competitor NAVs exist only in
  tool output and (unused) validity evidence.
- `season/reports.ts` comment names `get_competitors` as the neighbour publisher;
  the tool returns its rows under `relativeNavRows` (not a `BoardView`), so the
  separation is structural rather than enforced by those helpers.

## Repeatability / economy

- A new `createRun` always calls `createCompetitorArenaState(catalog.competitors, options.seed)`.
  A second season is a new run and therefore a fresh arena; the previous
  season's NAV state is not carried over.
- Running cost to the agent: three read-only calls (`get_competitors`,
  `get_shared_market`, `get_elevator_slots`) and the ordinary booking tools.
  No extra ledger entries are created by the arena.

## Gate check

| Gate | Result |
|---|---|
| Observable and recoverable | Pass — arena summary and relative rank are visible; enabling alternatives are named |
| Settled and durable | Pass — occupancy adjustment settled once in `scoreFarmRun`, same formula in `navFor` |
| Repeatable and economical | Pass — fresh arena per run, no competitor rows in the official board |

## Findings

- **NPC-05** (Low): `relativeNavEvidence` has no production caller.
- **NPC-03** (Medium): the competitor `standing` published in each row is static
  (opening jitter only); nothing in the tick updates it, so "beat their standing"
  has no live meaning in the current model.
- **NPC-01** (High): the published contractor capacity is not what the immediate
  booking gate enforces, so a reporting read and a booking outcome can disagree.

## Design note (not a finding)

The farm's relative-NAV row carries the occupancy cost while competitor rows do
not (the NPCs receive the custom-work return in their daily economics instead).
The asymmetry is intentional and documented at
`competitor-arena.ts#npcCapacityNavAdjustmentForArena`.

---

## Implementation status (2026-12-31)

**Implemented and verified.** NPC-05 is closed: `relativeNavEvidence` is produced
by `src/farmbench/season/attempt.ts` and stored as `AttemptManifest.relativeNav`
(neighbour context, never an official board row). NPC-03 is closed: competitor
`standing` advances daily in engine and preview. NPC-01 is closed. See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
