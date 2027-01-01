# The NPC-competitor benchmark farmer

Audit report for `prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-28. **Source-only audit**:
no runtime dispatcher probe was authorised or executed, so no claim below says
that a public tool call succeeded at runtime. Source-derived arithmetic is used
only to prove bounds and contradictions.

## Current verdict (2026-12-31)

**Implemented and verified.**

All findings in this report are closed against the current tree (NPC-01, NPC-03,
NPC-04, NPC-05 implemented; NPC-02 re-verified). Verification used targeted
`bun test` files and `bunx biome check` on touched files; see
[verification.md](verification.md) and the implementation status in
[findings-and-fixes.md](findings-and-fixes.md).

- **NPC-01 (High):** the immediate `hire_contractor` path now applies the
  published NPC contractor share through `bookContractor`, publishes the same
  `remainingCapacityPct` as `get_contractor_market` on refusal, and
  `shareArenaCapacity` delegates to the single `npcContractorSharePct`
  authority.
- **NPC-03 (Medium):** competitor `standing` advances daily from the bounded
  return in both the engine tick and the runner preview, staying inside 0..100.
- **NPC-04 (Low):** NPC supply pressure is consumed by the Night market pass
  (`createMarketSystem` → `stepMarketPrices`), so the settled close moves while
  `clearSharedMarket` remains an explicit read-only `projection: true`.
- **NPC-05 (Low):** `relativeNavEvidence` is emitted on completed attempt
  manifests as neighbour context (`AttemptManifest.relativeNav`) and never
  enters the official leaderboard.
- **NPC-02 (Low):** re-verified resolved — buyer ranking, matrix, delivery gate
  and unified queue all include NPC elevator occupancy.

## Pre-remediation audit verdict (2026-12-28 snapshot)

**Partially functional.**

- **Technical support:** the arena is exposed, built at run open from the
  competitor catalog and the shared seed, ticked once per simulation day by the
  canonical tick pipeline, mirrors the farm's elevator bookings into the shared
  slot window, and is observable through `get_competitors`,
  `get_shared_market`, `get_elevator_slots`, `get_elevator_matrix` and the
  observation `elevator` slice. Elevator-slot contention is enforced at the
  delivery pricing and booking gates. Relative NAV is published beside the farm
  and the official board is built only from attempt records.
- **Gaps:** the published NPC contractor-capacity share is **not** applied on
  the immediate `hire_contractor`/`bookContractor` path (F109-01/NPC-01, still
  open), so a pre-booked multi-week window and an immediate booking disagree;
  competitor `standing` is static; the shared-market basis is a read-only
  projection with no settlement caller; and the validity relative-NAV evidence
  helper has no production caller.
- **Economic result:** **not demonstrated.** No fixed-seed 365-day dispatcher
  run was executed, and no committed artifact measures this strategy. The
  arithmetic below shows what the arena would charge, not that a run is
  profitable.

## Persona protocol (recorded, not runtime-probed)

| Knob | Value |
|---|---|
| Fixed seed | `"109-npc-competitor-benchmark"` (any non-empty seed gives the same structure; the numbers below are seed-independent) |
| Ruleset | `realism_v1` (the sole ruleset; `catalogSystemOptions` accepts it but does not key on it) |
| Opening scenario | default `standard` opening state from `buildStartingState` / `createRun` |
| Horizon | 365 days × 4 phases = 1460 ticks (one crop year) |
| Competitors | 4 scripted NPC farms from `catalog/data/competitors/competitors.json`; scripted actors with no access to live farm seed or private state |
| Runtime probe | **none** — not authorised |

Competitors are scripted actors: `src/farmbench/engine/competitor-arena.ts#advanceCompetitorDayEconomics`
reads only catalog definitions, the completed clock, the arena itself and the
public market price map (`competitorMarketReturnBps`). They never read the farm
seed, farm inventory or another competitor's private state.

Evidence classes used in this report:

- **source-verified** — read directly from the current tree.
- **committed-artifact** — a checked-in JSON/evidence file; dated, not re-run here.
- **runtime-probed** — none.
- **historical** — prior report claims referenced only as leads.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-opening.md](01-opening.md)
- [02-tick.md](02-tick.md)
- [03-contention.md](03-contention.md)
- [04-choice.md](04-choice.md)
- [05-reporting.md](05-reporting.md)

## Findings at a glance (current, 2026-12-31)

| ID | Severity | Summary | Status |
|---|---|---|---|
| NPC-01 (F109-01) | High | NPC contractor share is enforced on the immediate booking path and published consistently | Implemented and verified |
| NPC-02 | Low | Buyer offers/matrix/settlement include NPC elevator occupancy | Resolved (re-verified) |
| NPC-03 | Medium | Competitor `standing` advances daily as a bounded live race | Implemented and verified |
| NPC-04 | Low | Shared-market NPC supply pressure settles the Night market close; clearing readout stays a projection | Implemented and verified |
| NPC-05 | Low | `relativeNavEvidence` is emitted on completed attempt manifests beside the official board | Implemented and verified |

### Pre-remediation findings snapshot (2026-12-28)

| ID | Severity | Summary | Status |
|---|---|---|---|
| NPC-01 (F109-01) | High | NPC contractor share is published but `bookContractor` ignores it on the immediate booking path | Open |
| NPC-02 | Low | Buyer offers/matrix/settlement now include NPC elevator occupancy | Resolved (source-verified) |
| NPC-03 | Medium | Competitor `standing` is seeded once and never advanced, so it cannot be "beaten" as a live race | Open |
| NPC-04 | Low | Shared-market basis/price clearing is a projection only (`projection: true`), no settlement caller | Open |
| NPC-05 | Low | `relativeNavEvidence` has no production caller; relative-NAV fairness evidence is never emitted | Open |

Resolved items from the implementation notes that are **not** re-reported:
live competitor tick wired into the dispatcher/facade, elevator-slot contention
enforced at delivery gates (`competitorQueueBuForDay`), relative rank kept out of
the official score, and the single canonical `DAILY_RETURN_BPS` re-exported by
`runner/competitors.ts` and `validity/competitors.ts`.

## Method

- Read `lat.md/events-markets.md#Supply shocks and competitors`,
  `lat.md/marketing-channels.md#Elevator and freight`,
  `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance`,
  `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/validity-evidence.md`,
  `README.md` and `CHANGELOG.md`; the current implementation map was
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md`.
- Re-derived every stage from source: `createRun`/`createSession` →
  `createCompetitorSystem` → `advanceCompetitorArenaState` → shared-capacity
  helpers → observation → reporting.
- No source, test, catalog, config or `lat.md/` file was modified.
