# Verification — NPC `npc-hansen` (shared market-arena entity)

This re-run re-derived every stage from current source. All verdicts are source-verified; no dispatcher, test-suite or model-provider run was performed.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Symbol-level verification

| Claim checked | Current source result | Evidence class |
| --- | --- | --- |
| `competitorOpeningEconomics` | Seed-only derivation at `competitor-arena.ts:51-73`; no live farm-state read | source-verified |
| `createCompetitorArenaState` | Called at run open (`facade.ts:164-172`) | source-verified |
| `createCompetitorSystem` | Installed as tick system (`systems.ts:211-212`, `facade.ts:288-291`, `dispatcher.ts:459-463`) | source-verified |
| `advanceCompetitorArenaState` | Exported, no production caller (`:287-295`) | source-verified |
| `publicCompetitorRows` | Called by `advanced-systems.ts:2039` and `foundation.ts:727` | source-verified |
| `competitorArenaSummary` | Called by both public market reads | source-verified |
| `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` | Only read at `competitor-arena.ts:181-184`; absent from `scoring.ts` | source-verified |
| `competitorQueueBuForDay` | Called at `logistics.ts:472,561,643,1233,1243` | source-verified |
| `elevatorSlots` | `catalog.competitors[0]` only (`:110-113,134`) | source-verified |
| `get_competitors` | Registered at `advancedSystemsToolEntries:2084`; always `OK` | source-verified |
| `shareArenaCapacity` / `clearSharedMarket` / `relativeNavRanking` | No live caller outside `validity/competitors.ts` | source-verified |
| prior dated reports | Commits dated before this re-run; consulted only for finding IDs | committed-artifact |
| fixed-seed dispatcher behaviour | Not re-probed (no authorisation) | not re-probed |

## Resolved versus still reproducing

- Prior arena-creation/tick/tool-exposure gaps: **resolved** and verified in current source (see README "Now-fixed items").
- Every active finding in `findings-and-fixes.md` **still reproduces** against current symbols and line numbers; none was carried forward on dated evidence alone.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
