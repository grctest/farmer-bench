# Stage 5 – Management practices: best and worst

**Stage question:** Do tillage, planting, spraying and harvest interventions mutate persisted state, is residue handling compatible with the stubble flag, and does a sorghum harvest header actually cover the crop?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – till/plant/spray/harvest actions exposed | source-verified |
| Reachable | Pass – requires machine, operator, field state | source-verified |
| Executed | Pass – work orders bind or queue | source-verified |
| Effective | Pass – interventions change crop/soil state | source-verified |
| Observable & recoverable | Pass – blocked work stays recoverable | source-verified |
| Settled & durable | Pass – state persists | source-verified |
| Repeatable & economical | Pass – guard paths fail safely | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| No-till refuses till | `coop-system.ts:866` (`tillageSystemForbids`) | SV | refuses |
| Header covers sorghum | `machinery.ts:967-972` (`headerCoversCrop`) + `catalog/data/equipment.json:828` corn header scope includes sorghum | SV | accepted |
| Combine settings windows | `machinery.ts:1615-1665` (`COMBINE_SETTING_WINDOWS`, `crackedGrainDockPct`) | SV | live |
| Machine configure check | `machinery.ts:832` (`checkMachineConfigure`) | SV | live |
| Mulch bonus to soil | `timing-curves.ts:1145`; consumed at harvest | SV | sorghum included |
| Residue factor for stubble | `crop-completion.ts:183` (sorghum residue 1.0) | SV | present |
| Trafficability blocks forced work | `agronomy.ts:1403`; `machinery-system.ts:195` | SV | live |

## Trace

`till`/`plant`/`spray`/`harvest` tool → work-order variant → activation (`registry-work-order-*.ts`) → `machinery-system.ts` runs on scheduled day → `applyCropWorkOrderCompletion` mutates stand/soil → residue and history written → observation.

## Source-verified specifics

- The corn 8-row header lists `sorghum` in `crop_scope`, and `headerCoversCrop` is a plain membership test, so sorghum is not forced into a mismatch penalty.
- The stubble flag is backed by a 1.0 residue factor and membership in `MULCH_BONUS_CROPS`.

## Gaps

- Planter/sprayer calibration paths are shared machinery; I did not exhaustively re-derive each worst-practice branch.
