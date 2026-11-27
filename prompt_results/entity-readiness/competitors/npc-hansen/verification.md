# Verification record — `npc-hansen` audit

## Frame recorded

Seed `farmbench` (declared only, no runtime evidence used), ruleset `standard`, catalog opening `central-iowa-shared-arena` with `npc-hansen` as the first definition, horizon 365 days. No seed-dependent profitability claim is made.

## Done

- Direct reads: `engine/competitor-arena.ts` (full), `catalog/data/competitors/competitors.json` (full), `tools/registry/logistics.ts` (`competitorQueueBuForDay`, `withFarmSlotReservation`, delivery gate call sites), `tools/registry/advanced-systems.ts` (`competitorsTool`, `advancedSystemsToolEntries`), `engine/scoring.ts` (`scoreFarmRun`, `navAssetTotalCents`), `engine/state/invariants-advanced-systems.ts` (arena assertions), `engine/systems.ts`, `engine/facade.ts`, `runner/dispatcher.ts` (system installation).
- Source-wide symbol search for `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`, `createCompetitorSystem`, `competitorQueueBuForDay`, `get_competitors`.
- Targeted extracts of `lat.md/events-markets.md#Supply shocks and competitors`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`, `lat.md/marketing-channels.md`.

## Not done

No dispatcher invocation, no runtime probe, no `bun test`, no check chain, no live model provider, no writes outside this output folder.

## Cross-checks

| Check | Method | Result |
|---|---|---|
| Single catalog identity | source read of JSON + `createCompetitorArenaState` | source-verified |
| Bounded opening economics | arithmetic read of `competitorOpeningEconomics` | source-verified |
| Tick not read-path advance | caller search + read-only handler | source-verified |
| Slot removal and `SLOT_FULL` | caller read of logistics/elevator | source-verified |
| Constant used in farm scoring | source-wide search of `scoring.ts` | absent → NH-01 |
| Arena asserted by invariants | `invariants-advanced-systems.ts:217,599-634` | source-verified |

**Verdict:** Partially functional. Technical support present for identity, tick and slot constraint; economic scoring effect absent. All evidence is source-verified or committed-artifact; no runtime-probed claim is made.
