# Stage 9 — Interaction with the forage enterprise

**Question:** Is the bale-to-feed loop real (bales → storage → feed value or sale), do wet bales create a Night loss/quality dock, does storage gate bales, and is custom baling a reachable alternative with its own cost?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — custom baling has no forage effect | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `bale_forage` settles a graded lot and inventory row | `applyForageWorkOrderCompletion` `src/farmbench/engine/forage.ts:1223` → `baleForage` `:908` | source-verified | Pass |
| 15–18% band governs moisture factor; 20–30% harvest moisture is the cut input | `FORAGE_CROPS` `:80`; `moistureFactor` in `baleForage` | source-verified | Pass |
| `bale_straw` converts residue to straw-bedding | `src/farmbench/engine/crop-operations.ts:2163` | source-verified | Pass |
| Storage capacity gates bales, windrow kept on refusal | `forage.ts:997`; `storageCapacityAvailable` `src/farmbench/engine/storage-logistics.ts:754` | source-verified | Pass |
| Wet bales draw combustion/spoilage at Night | `advanceForageNight` `forage.ts:680` | source-verified | Pass |
| Bale lots feed livestock / sale | `forageLotSaleBlockReason` `forage.ts:325`; forage budget closure | source-verified | Pass |
| Custom baling books crew-days and debits cost | `src/farmbench/tools/registry/machinery/hire-contractor.ts:778` (`baling: 'bale_straw'`) | source-verified | Pass |
| Custom baling is recorded-only, moves no forage | `hire-contractor.ts:199` description; only harvest/spray/till apply field effects (`:850+`) | source-verified | **Fail** |

## Trace

`manage_forage schedule bale_forage` → order completes → `baleForage` prices moisture/quality/delay → `pay` storage cost → lot + inventory row → Night `advanceForageNight` spoils/combusts → `manage_forage sell_forage` or livestock feed consumes the lot → NAV includes inventory value (`scoreFarmRun` `src/farmbench/engine/scoring.ts:565`).

## Specifics and gaps

- The bale counter is not record-only: it changes quality, storage and feed/sale value.
- **BALER-03:** the contractor baling alternative is decorative for forage: it books crew-days and charges cash but applies no bale settlement. The prompt requires a reachable alternative with its own cost, not a no-op.
