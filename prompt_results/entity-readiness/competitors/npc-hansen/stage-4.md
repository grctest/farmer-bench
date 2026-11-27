# Stage 4 — Scoring effect (`npc-hansen`)

**Frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Class | Result |
|---|---|---|---|
| `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` prices NPC capacity into scoring | `competitor-arena.ts:24-25`; sole use at `181-184`; `engine/scoring.ts#scoreFarmRun:968-1010` | source-verified | **False as advertised** |
| Absent arena leaves scoring bit-identical | `scoreFarmRun:968-1010` (no `state.competitors` read) | source-verified | Trivially true |
| NPC NAV/cash do change with capacity | `competitor-arena.ts:175-208` | source-verified | Present (NPC's own books) |

## Complete trace

- **Exposed / reachable:** the constant is exported (`competitor-arena.ts:24-25`) and re-exported through public barrels, so it is discoverable. No tool argument influences it.
- **Executed:** the only production read is inside `createCompetitorSystem`: `customWorkBps = round((capacityUnits / 5_000) * 20)` (`181-184`), folded into the NPC's own `returnBps` (`195-197`), which changes that NPC's NAV and cash (`198-208`). For npc-hansen this contributes 7 bps/day at its declared 35% share.
- **Effective:** farm NAV is computed by `scoreFarmRun` from `computeNav`/`forcedLiquidationBreakdown` over `openingState`/`terminalState` (`scoring.ts:982-999`) and `stewardshipSignals`/`soilServiceCreditCents` (`1007-1008`). A source-wide search for the constant name finds no reference in `scoring.ts` or any scoring helper; no arena field is read there.
- **Consequence:** the documented "NPC capacity priced into farm scoring" does not exist. The arena does constrain *cash flow* through `SLOT_FULL`/queue idle cost (`logistics.ts:561-573,645-655`), so an indirect NAV effect can arise from delayed sales, but that is a different mechanism and is not the advertised bps constant.
- **Absent-arena identity:** because neither `scoreFarmRun` nor `computeNav` reads `state.competitors`, adding or removing the arena leaves the score function's inputs unchanged for identical farm states. This is a source-verified observation, not a runtime hash probe.

## Verdict

**Not functional as advertised** (`NH-01`, High). NPC capacity affects NPC books and elevator queueing, but not farm scoring through `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`.
