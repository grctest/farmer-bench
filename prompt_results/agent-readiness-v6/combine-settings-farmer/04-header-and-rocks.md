# Stage 4 — Header and rocks

**Gate verdict: partial.** The whole-field harvest path refuses an incompatible header at booking and prices an acknowledged mismatch at settlement. The zoned path ignores `headerId`/`mismatchOverride`, so the override is dead there; dispatch still refuses an incompatible machine-bound header. Rock ingestion prices damage and downtime in both paths from persisted stone/trap state.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| `configure_machine` | `src/farmbench/tools/registry/machinery-configure.ts:37`; header binding/validation `:80-232`; settings `:417-440` | source-verified |
| Header catalog scope | `headerCompatibilityForCrop` (`engine/application-constraints.ts`) used at `registry-work-order-harvest.ts:299` and dispatch `machine-capability.ts:906` | source-verified |
| Whole-field refusal | `IMPLEMENT_INCOMPATIBLE` when unknown or crop-incompatible header (`registry-work-order-harvest.ts:288-318`); `headerMismatchAtOrder` (`harvest.ts:483`) at `:361-376` | source-verified |
| Override | `mismatchOverride` sets `headerMismatch: true` in the effect (`registry-work-order-harvest.ts:284-317,469`) | source-verified |
| Priced mismatch | `harvestToInventory` applies `headerMismatchOutcome(false, price)` when the lot input carries the flag (`harvest.ts:842-849`); `HEADER_MISMATCH_LOSS_PCT = 18` and 5% dockage (`harvest.ts:437-467`) | source-verified |
| Zoned gap | `createZonedHarvestWorkOrder` never reads `headerId` or `mismatchOverride` and writes no `headerMismatch` (`registry-work-order-harvest.ts:752-757`) | source-verified |
| Dispatch gate | `machineCapabilityVerdict` refuses an incompatible bound header unless acknowledged (`machine-capability.ts:905-936`) | source-verified |
| Rock trap state | Machine `rockTrap?.engaged` read at settlement (`crop-completion-harvest.ts:846-853`) | source-verified |
| Rock economics | `rockIngestionOutcome` (`harvest.ts:517`); `ROCK_INGESTION_DAMAGE_CENTS = 25,000`, 2 days downtime (`:501-504`); downtime applied via `applyHarvestDowntime` (`:538`, called `crop-completion-harvest.ts:854-862`) | source-verified |
| Later availability | Downtime sets `readyTick`/`outOfService` so the machine cannot be bound (`harvest.ts:530-537`); machinery Night clears ready repairs (`completeReadyRepairs`) | source-verified |
| Observation | `COMBINE_SETTINGS_LOSS` notice; harvest report `crackedGrainPct`; machine status | source-verified |
| Ledger/NAV | Mismatch dockage reduces lot value (`harvest.ts:908-914`); rock damage posts through the machinery/repair path | source-verified |
| Gate verdict | Partial — V32-04 | source-verified |

## Findings in this stage

- **V32-04 (Medium)**: on zoned fields the `headerId` and `mismatchOverride` arguments are ignored (`registry-work-order-harvest.ts:752-757`), so the advertised "force a mismatch and pay the priced loss" path cannot be reached; an incompatible header is instead refused at dispatch with no priced alternative. Historical V32-03 is **resolved for the whole-field path** only.
