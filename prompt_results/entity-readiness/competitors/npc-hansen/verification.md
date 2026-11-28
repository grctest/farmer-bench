# Verification — NPC `npc-hansen`

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

## What was read (direct reads, current tree)

- `lat.md/events-markets.md`
- `lat.md/marketing-channels.md`
- `lat.md/enterprise-economics.md`
- `lat.md/agent-readiness.md`
- `README.md`
- `CHANGELOG.md`
- `src/farmbench/engine/competitor-arena.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/catalog/data/competitors/competitors.json`

## What was verified

- `competitorOpeningEconomics` derives bounded NAV/standing/cash from catalog + seed with no caller input (**source-verified**)
- `createCompetitorSystem` is installed in the systems pipeline and advances once per completed clock (**source-verified**)
- `publicCompetitorRows` returns only persisted public competitor records (**source-verified**)
- `elevatorSlots` writes real `bookedUnits` consumed by the delivery write path (**source-verified**)
- a direct search of `scoring.ts` finds no arena or `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` reference (**source-verified**)
- `SLOT_FULL` is emitted by `logistics.ts`, not by the `get_competitors` read (**source-verified**)

## What was NOT verified

No fixed-seed 365-day run or public-dispatcher probe was authorized; NPC NAV paths and slot full behavior are source-derived only. `npc-hansen` economics for any specific seed are not quantified here.

## Resolved findings removed from the current finding set

No recently fixed item was found for this entity: `competitor-arena.ts`, `scoring.ts` and the competitor tool entries are unchanged relative to the dated report, and all four findings remain source-verified against current symbols.
