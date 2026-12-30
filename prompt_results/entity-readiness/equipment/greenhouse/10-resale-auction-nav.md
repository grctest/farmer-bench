# 10. Resale, auction and NAV

The climate seam is not an asset. The protected-cultivation structure is
(one `state.structures` row per build).

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| Structure sale price from source truth | `structureSaleGrossCents` (`structures.ts:201`) = `min(structureResaleValueAtCondition(structure), structureSaleBasisCents(structure))`; caller price args collected into `ignoredArgs` | pass |
| `resaleValueAtCondition` live for structures | `structureResaleValueAtCondition` (`machinery.ts:514`) → `resaleValueAtCondition` (`:493`) | pass |
| Commission / transport | `auctionSettlement(gross, AUCTION_TRANSPORT_CENTS)` (`machinery.ts:2218`) | pass |
| `auctionRealisedGrossCents` for structures | `:2058` requires `engineHours`/`machineId`; only `machinery-auction.ts` calls it | **not wired** (**F-12**) |
| Storm-damaged worth less | `applyStructureWeatherDamage` → `applyStructureConditionWrite` → condition-scaled `resaleValueCents` | pass |
| Sale clears the seams | `clearProtectedStructureSeams` (`protected-cultivation.ts:230`) removes `field.protectedStructure` + `greenhouseClimate` + the `extendedSystems.protectedStructures` record | pass |
| Sale removes NAV asset | `sell_structure` filters `state.structures` before clearing seams | pass |
| Double sale blocked | second call → `UNKNOWN_STRUCTURE`; invariants require every `protectedStructures` record to have a `state.structures` row (`invariants-extra.ts:238`) | pass |
| In-use sale blocked | `structureInUse` (`structures.ts`) — inventory, herd, laid-up machine, active work order | pass |
| Ledger balanced | cash debit, `structures` credit up to live balance, `other_income`/`losses` balancing | pass |
| NAV counts protected structures | `computeNav`/`scoreFarmRun` sums `state.structures` (condition-scaled) | pass |
| Seam has no NAV | invariants reject a climate seam without an owning structure (`assertGreenhouseState`) | pass |
| Distinct disable path | `manage_greenhouse action=disable` → `disableGreenhouseClimate` keeps the cover | pass |

## Result

**Functional** (source-verified), with no structure auction path (F-12).
