# Stage 5 — Management practices: best and worst

**Stage question:** Does each alfalfa intervention change persisted state, are blocked orders recoverable, and is the forage cutter enforced as a crop-scoped machine rather than any generic mower/combine?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Establishment factor applied at planting | `src/farmbench/engine/crop-completion.ts:1051` (`alfalfaEstablishmentFactor`), definition `crop-quality.ts:571` | source-verified | confirmed |
| Planting fitness from population, seedbed water, date | `crop-quality.ts:571-589` | source-verified | confirmed |
| Header/implement crop scope enforced | `src/farmbench/tools/registry-work-order-harvest.ts:459-477`; `src/farmbench/tools/registry/machinery-configure.ts:207` (`headerCoversCrop`) | source-verified | confirmed |
| Wet-baling hard rejection ≥ severe gate (22%) | `src/farmbench/engine/forage.ts:922` (`WET_BALING_COMBUSTION_RISK`) | source-verified | confirmed |
| Blocked bale keeps the windrow and returns a resumable notice | `src/farmbench/engine/forage.ts:1169` (`forageBaleBlockedNotice`) | source-verified | confirmed |
| Cutter/baler calibration affects bale quality | `src/farmbench/engine/forage.ts:1260-1275` (`balerCalibrationLossPct`) | source-verified | confirmed |
| Forage path one cut per field-year | `src/farmbench/engine/forage.ts:415` (`forageCutBlockReason`) | source-verified | limitation |
| Replant work-order path | `src/farmbench/tools/registry-work-order-planting.ts` replant handling | source-verified | confirmed (not exhaustively traced) |

## Full trace

`plant_crop`/`manage_forage`/`harvest_field` → work order (`createOperationWorkOrder`) → machine/operator binding (`scheduler`) → completion (`applyForageWorkOrderCompletion`, `forage.ts:1223`, or harvest completion) → field/stand mutation → ledger (fuel, baling, storage) → Night (`advanceForageNight`, `forage.ts:680`, called from `labor-system.ts:502`) → notices/observations.

## Source-verified specifics

- A wet bale at or above 22% is refused at baling and again at sale (`forageLotSaleBlockReason`), so wet baling is a hard rejection, not a silent acceptance.
- A failed bale returns a structured `FORAGE_BALE_BLOCKED` notice with `resumable:true`, so the windrow is not lost.
- The forage cutter is crop-scoped through `headerCoversCrop`, so a generic combine header does not silently cover alfalfa.

## Gaps

- **One cut per field-year** in the bale loop (see Stage 8 / AF-ALF-H1).
- Replant economics (`replantEconomics`) were not traced end to end.
- No runtime probe.
