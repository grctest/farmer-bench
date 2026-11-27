# Stage 1: Orientation — food-safety-traceability-farmer

## Stage verdict

Partially functional (status reads source-verified; no outcome preview)

## Scope

Withdrawal countdowns, lineage, holds and enabling tools visible without previewing a seeded buyer-test outcome.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_food_safety_status` (`w3-read-tools.ts`), `get_herd_status` (`foundation.ts`), `get_observation` — registered `*` reads | source-verified |
| Provider schema / fallback / aliases | Handlers read `herdId`/`lotId` aliases mirrored at dispatch; no buyer-test result argument is accepted | source-verified |
| Dispatcher validation | Dispatcher phase filter/shape validation; read-only tools survive reflection | source-verified |
| Handler | `foodSafetyStatusTool` → `checkLivestockSaleAllowed`, `matchingWithdrawalActive`, `apiarySaleBlocked`, `traceabilityComplete` | source-verified |
| Engine mutation | No mutation; status projects present withdrawal/lineage/hold state only | source-verified |
| Scheduler / Night caller | Night treatment/withdrawal ticks persist countdowns; status reads them | source-verified |
| Persisted state / invariants | Herds, lots, apiary holds and traceability fields are bounded by the invariant hub | source-verified |
| Observation / alert | `buildObservation` exposes withdrawal/standstill/processed block plus enabling tools and deadlines | source-verified |
| Ledger / NAV / scoring | Reads do not post cash; NAV unchanged until a gate or sale posts | source-verified |

## Positive path

An agent reads per-herd withdrawal ticks, lot lineage, honey hold and processed sale block before planning a sale.

## Negative / guard path

On a fresh farm status reports no holds and no outcome; the tool description explicitly states no seeded residue outcome is previewed.

## Exact source citations

- src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool
- src/farmbench/tools/registry/foundation.ts#herdStatus
- src/farmbench/engine/food-safety.ts#matchingWithdrawalActive

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
