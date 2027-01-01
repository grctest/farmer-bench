# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime
probe was run; `bun test` and the full check chain were not executed.

## Source symbol anchors

Occurrence counts are `\bSYMBOL\b` matches across `src/` (declaration included).

| Anchor | File present | Symbol present | Exported | Occurrences | Live caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` | yes | yes | yes | 7 | `competitorState`, `runner/competitors.ts` |
| `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` | yes | yes | yes | 8 | `facade.ts`, `dispatcher.ts` |
| `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` | yes | yes | yes | 5 | tick system + validity |
| `src/farmbench/engine/competitor-arena.ts#elevatorSlots` | yes | yes | no (module-private) | 22 | internal to `createCompetitorArenaState`/`advanceCompetitorArenaOneDay` |
| `src/farmbench/engine/competitor-arena.ts#competitorElevatorQueueUnits` | yes | yes | yes | 3 | `competitorQueueBuForAbsoluteDay`, `elevatorSlots` |
| `src/farmbench/engine/competitor-arena.ts#npcContractorSharePct` | yes | yes | yes | 5 | `contractorContext` (`hire-contractor.ts:179`), `foundation.ts:982` |
| `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` | yes | yes | yes | 15 | `get_competitors`, `get_shared_market`, observation |
| `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` | yes | yes | yes | 8 | `get_competitors`, `get_shared_market` |
| `src/farmbench/engine/competitor-arena.ts#NPC_ANNUAL_NAV_RETURN_BAND_BPS` | yes | yes | yes | **1** | **no production caller** (F-02; test-only) |
| `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` | yes | yes | yes | 5 | `scoreFarmRun`, `navFor` |
| `src/farmbench/runner/competitors.ts#clearSharedMarket` | yes | yes | yes | 5 | `get_competitors` (`advanced-systems.ts:3150`) |
| `src/farmbench/runner/competitors.ts#shareArenaCapacity` | yes | yes | yes | 4 | `get_competitors` (`advanced-systems.ts:3103`) |
| `src/farmbench/runner/competitors.ts#relativeNavRanking` | yes | yes | yes | 8 | `get_competitors` (`advanced-systems.ts:3156`), validity |
| `src/farmbench/validity/competitors.ts#relativeNavEvidence` | yes | yes | yes | 2 | no production caller (test-only) |
| `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` (tool name) | yes | yes | n/a (tool object) | 4 | registered in `advancedSystemsToolEntries` |

## Source files cited

- `src/farmbench/engine/competitor-arena.ts` — present (572 lines; F-03/F-02 anchors)
- `src/farmbench/engine/facade.ts` — present (arena at `:200–207`; tick at `:314–317`)
- `src/farmbench/engine/observe-views.ts` — present (elevator owners `:2845+`; contractors `:8133+`)
- `src/farmbench/engine/scoring.ts` — present (`npcCapacityNavAdjustmentCents` `:1367`; `scoreFarmRun` `:1408`)
- `src/farmbench/engine/state/nav.ts` — present (`navFor` `:34–52`)
- `src/farmbench/engine/systems.ts` — present (`competitors` slot `:283–285`)
- `src/farmbench/engine/tick.ts` — present (`CANONICAL_SYSTEM_ORDER` `:26–42`)
- `src/farmbench/runner/competitors.ts` — present (`clearSharedMarket` `:172`, `shareArenaCapacity` `:234`, `relativeNavRanking` `:284`)
- `src/farmbench/runner/dispatcher.ts` — present (`competitors` system `:462–466`)
- `src/farmbench/tools/registry/advanced-systems.ts` — present (`get_competitors` `:3064`)
- `src/farmbench/tools/registry/foundation.ts` — present (`sharedMarketReport` `:965`; F-01 `:1025–1046`)
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present (`contractorContext` `:170–188`)
- `src/farmbench/validity/competitors.ts` — present (`relativeNavEvidence` `:33`)
- `src/farmbench/season/reports.ts` — present (`BoardSource` `:121`; `tagBoardRows` `:147`)
- `src/farmbench/catalog/data/competitors/competitors.json` — present (`npc-willow` `:44–58`)
- `src/farmbench/catalog/data/community/neighbours.json` — present (`neighbour-apiary` `:29–37`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes (`get_competitors` line 88; F-06 line 89) |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/events-markets.md#Supply shocks and competitors` | yes |
| `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` | yes |
| `lat.md/enterprise-economics.md#Apiary quality` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/validity-evidence.md#Archive and drift comparison` | yes |

## Committed-artifact tests that encode this entity (not executed in this pass)

- `tests/unit/engine/enh-competitor-arena-authority.test.ts` — determinism, idempotence, public
  row copies, summary owner shares, preview/tick parity, relative NAV, shared-market supply,
  symmetric market return and annual band.
- `tests/unit/entity-readiness/competitors-elevator-queue.test.ts` — NO-07 owner-derived queue,
  farm reservation mirror, `group` share, NP-04 calendar queue, NW-04 crop-only entity (no apiary),
  starting parcel resolution, NO-08 one contractor capacity authority.
- `tests/unit/runner/drivers-scenarios-competitors.test.ts` — `relativeNavRanking`/`shareArenaCapacity`
  shape and determinism.

## Summary

- Anchors checked: 15
- Missing anchors: 0
- Unexported anchors: 1 (`elevatorSlots`, module-private by design — retracted as a finding)
- Zero-caller / disclosure gaps: `NPC_ANNUAL_NAV_RETURN_BAND_BPS` (F-02);
  `relativeNavEvidence` (validity evidence helper, test-only); `tagBoardRows('neighbour')` (F-08)
- `lat.md` references unresolved: 0
- Runtime probes: 0

---

## Implementation verification (2026-12-31)

Targeted checks run after the implementation:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/npc-willow-readiness.test.ts` | PASS — 8 tests, 42 assertions (F-01..F-08) |
| `bun test tests/unit/entity-readiness/competitors-elevator-queue.test.ts tests/unit/season/board-source.test.ts` | PASS — 14 tests, 56 assertions |
| `bun test tests/unit/entity-readiness/npc-orchard-readiness.test.ts` | PASS — 9 tests, 63 assertions |
| `bun test tests/unit/engine/enh-competitor-arena-authority.test.ts` | PASS — 15 tests, 85 assertions |
| `bun test tests/unit/entity-readiness/npc-hansen-readiness.test.ts tests/unit/entity-readiness/npc-prairie-readiness.test.ts` | PASS — 10 tests, 79 assertions |
| `bunx biome check tests/unit/entity-readiness/npc-willow-readiness.test.ts` | PASS — no issues |
| `bunx biome check src/farmbench/engine/observe-views.ts tests/unit/entity-readiness/npc-willow-readiness.test.ts` | PASS — warnings only (pre-existing shadowed variable / info) |
| `bunx biome check src/farmbench/tools/registry/foundation.ts` | FAIL — pre-existing `assist/source/organizeImports` error over the whole pre-existing import block; no new lint error from the changed lines |
| `lat check` | FAIL — 273 pre-existing repository errors (none introduced by this change; the two edited `lat.md` files add no new error) |
| `bunx tsc --noEmit -p <scoped tsconfig covering the touched files>` | Environment-limited: did not finish within the scoped time budget and was terminated; no type error output was produced |

Runtime probes are still zero (no long 365-day dispatcher sweep was run). Behaviour change was
verified through the tool invocation path in `npc-willow-readiness.test.ts` and the existing
competitor suites listed above.
