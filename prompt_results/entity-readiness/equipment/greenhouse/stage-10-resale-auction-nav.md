# Stage 10 - Resale, auction and NAV

## Stage question

The climate seam is not an asset, but protected-cultivation structures are. Do `resaleValueAtCondition` and `auctionRealisedGrossCents` have live callers for those structures, does the sale price come from source truth, do cash and NAV post once, is a storm-damaged structure worth less, does disposal remove it while the field seam is cleared through a distinct path, and does `scoreFarmRun` count both correctly?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Structure resale priced at condition | `src/farmbench/engine/machinery.ts#structureResaleValueAtCondition` | source-verified | Confirmed |
| Auction economics (3% + 15,000 c, 4%/yr, 0.4 floor, ±10%) | `src/farmbench/engine/machinery.ts:1689-1705`, `#auctionRealisedGrossCents`, `#auctionSettlement` | source-verified | Confirmed |
| Structure sale posts cash and removes the structure | `src/farmbench/tools/registry/structures.ts:200-295` | source-verified | Confirmed |
| Sale clears the climate seam and field cover | `src/farmbench/tools/registry/structures.ts:272` calling `clearProtectedStructureSeams` (`protected-cultivation.ts:173-202`) | source-verified | Confirmed |
| Distinct climate-disable path | `manage_greenhouse action=disable` -> `disableGreenhouseClimate` (`greenhouse-climate.ts:147-164`) | source-verified | Confirmed |
| Storm damage lowers condition and resale | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233-1300`) | source-verified | Confirmed |
| Scoring includes structures | `src/farmbench/engine/scoring.ts:272-369`, `#scoreFarmRun` (`:1028`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `sell_structure` (structures), `list_machine_auction`/`settle_machine_auction` for machines, `manage_greenhouse action=disable`.
2. **Schema** - `structureId`.
3. **Handler** - structure sale computes settlement and clears seams (`structures.ts:272`).
4. **Engine mutation** - removes `state.structures` entry and the `extendedSystems.protectedStructures` entry; clears `field.protectedStructure` and `field.greenhouseClimate`.
5. **Scheduler/Night** - none for the sale.
6. **Observation** - returns gross, commission, transport, proceeds, book value, gain/loss.
7. **Ledger/NAV** - `cash`, `structures`, `other_income`/`losses` entries once.
8. **Invariants** - a climate seam cannot survive without its owning structure (`assertGreenhouseState`).

## Source-verified specifics and gaps

- The seam is not itself sellable; only the structure is. Selling the structure removes the seam, so a sold greenhouse cannot keep yielding protected quality or drawing energy.
- A storm-damaged structure has lower condition and therefore lower resale and hammer value.
- `manage_greenhouse action=disable` is the distinct climate-only path that clears the cover and seam without a sale.
