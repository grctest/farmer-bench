# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. Evidence class is `source-verified` throughout. **No runtime dispatcher
probe was run** (not authorised); a `runtime-probed` claim is absent by design.

## Persona fixings recorded for any future probe

| Knob | Value |
|---|---|
| Seed | `"109-npc-competitor-benchmark"` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`buildStartingState` / `createRun`) |
| Horizon | 365 days, 1460 phase ticks |
| Runtime probe | not performed |

## Source symbol anchors

| Anchor (owner file#symbol) | File | Exported | Occurrences in `src/` | Note |
|---|---|---|---|---|
| `engine/competitor-arena.ts#advanceCompetitorArenaState` | present | yes | 5 | live tick |
| `engine/competitor-arena.ts#competitorOpeningEconomics` | present | yes | 7 | opening seed |
| `engine/competitor-arena.ts#competitorBookedUnits` | present | yes | 3 | booking share |
| `engine/competitor-arena.ts#competitorArenaSummary` | present | yes | 15 | also imported by `engine/observe-views.ts` |
| `engine/competitor-arena.ts#createCompetitorSystem` | present | yes | 8 | also imported by `runner/dispatcher.ts` and `engine/facade.ts` |
| `runner/competitors.ts#shareArenaCapacity` | present | yes | 4 | read-only caller: `get_competitors` |
| `engine/competitor-arena.ts#npcContractorSharePct` | present | yes | 5 | production contractor share |
| `tools/registry/logistics.ts#competitorQueueBuForDay` | present | yes | 7 | elevator contention gate |
| `engine/competitor-arena.ts#competitorQueueBuForAbsoluteDay` | present | yes | 3 | roster calendar fact |
| `engine/contractor-capacity.ts#bookContractor` | present | yes | 10 | immediate booking gate (NPC-01) |
| `runner/competitors.ts#relativeNavRanking` | present | yes | 8 | relative NAV |
| `validity/competitors.ts#relativeNavEvidence` | present | yes | 1 | no production caller (NPC-05) |
| `runner/competitors.ts#clearSharedMarket` | present | yes | 5 | projection only |
| `engine/scoring.ts#npcCapacityNavAdjustmentCents` | present | yes | — | terminal settlement |

The prompt cites `src/farmbench/engine/observe-views.ts#competitorArenaSummary`
and `src/farmbench/runner/dispatcher.ts#createCompetitorSystem`. Both are
defined and exported in `src/farmbench/engine/competitor-arena.ts` and imported
by those files; this is an anchor-owner path mismatch in the prompt, not a
missing symbol. The earlier report claiming these symbols were "not exported"
was incorrect and has been replaced.

## Source files checked

- `src/farmbench/engine/competitor-arena.ts`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/nav.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/custom-job-market.ts`
- `src/farmbench/runner/competitors.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/dispatcher-scripted.ts`
- `src/farmbench/validity/competitors.ts`
- `src/farmbench/season/reports.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/catalog/competitors.ts`
- `src/farmbench/catalog/schemas.ts`
- `src/farmbench/catalog/data/competitors/competitors.json`
- `src/farmbench/catalog/data/grain-handling/receiving.json`

## Tests inspected (not executed)

- `tests/unit/engine/enh-competitor-arena-authority.test.ts` — opening
  determinism, idempotent advancement, preview/tick NAV parity, market term.
- `tests/unit/runner/drivers-scenarios-competitors.test.ts` — arena share,
  relative NAV evidence, preview/engine parity.
- `tests/unit/engine/competitors-elevator-queue.test.ts` — shared elevator queue,
  calendar-fact occupancy, contractor share on market/competitor read paths.
- `tests/unit/engine/p0-grain-quality-integrity.test.ts` — queue value assertions.

No test in the tree asserts that the immediate `hire_contractor` gate refuses a
booking because of the NPC contractor share, which is the NPC-01 gap.

## lat.md references resolved

| Reference | Result |
|---|---|
| `lat.md/events-markets.md#Supply shocks and competitors` | present |
| `lat.md/scoring.md` | present |
| `lat.md/marketing-channels.md#Elevator and freight` | present |
| `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` | present |
| `lat.md/tool-catalog.md` (competitors section) | present |
| `lat.md/tool-plumbing.md` | present |
| `lat.md/tools.md` | present |
| `lat.md/validity-evidence.md` | present |
| `lat.md/validity.md` | present |

Also read per instruction: root `README.md` and `CHANGELOG.md`; all non-test
Markdown files directly under `lat.md/` scanned for competitor/arena references.
`lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Arithmetic checks (source-derived; proves bounds, not runtime success)

- Sum of `contractor_capacity_pct` = 35 + 20 + 55 + 10 = 120.
- `competitorBookedUnits` sum = 6000; reserved farm equal slot =
  floor(5000 / 5) = 1000; `competitorElevatorQueueUnits` = 4000.
- `npcContractorSharePct(arena, 100)` = 54.55%.
- Occupancy ratio 4000 / 5000 = 0.8 → NAV adjustment = 16 bps of terminal NAV.
- Immediate contractor booking accepts against farm-only quote (NPC-01), so it
  cannot be bounded by the published share.

## Summary

- Cited source anchors: 14; missing: 0; unexported: 0; zero-caller: 0.
- Anchor-owner mismatches in the prompt: 2 (both symbols live in
  `competitor-arena.ts` and are imported by the cited files).
- `lat.md` references unresolved: 0.
- Runtime probes: 0.
- Open findings: NPC-01 (High), NPC-03 (Medium), NPC-04 (Low), NPC-05 (Low).
- Confirmed resolved in current source: F109-02, NPC-02, live tick, elevator
  contention gate, relative-rank score separation.
