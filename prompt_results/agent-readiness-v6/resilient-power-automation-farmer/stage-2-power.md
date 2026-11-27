# Stage 2: Power — resilient-power automation farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Generator purchase, grid outage reporting, refuelling, automatic-transfer prerequisites, load coverage, nightly fuel burn, ledger cost and low-reserve recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `buy_automation assetKind=generator_auto_transfer` (`tools/registry/operations.ts`), `report_grid_outage` (`:969`), `refuel_generator` | source-verified |
| Provider schema / fallback | `days`, `assetKind`, `linkedId`, litres keys registered | source-verified |
| Dispatcher validation | `reportGridOutage` requires safe integer `days` in [1, `MAX_OUTAGE_DAYS=30`] (`:174-176`) | source-verified |
| Handler | `operations.ts:979` calls the engine and returns `powerAvailable(result.state)` | source-verified |
| Engine mutation | `reportGridOutage` (167-196) sets `gridUp:false`, `outageDaysRemaining`, `cause`; `advancePowerNight` (232-280) burns load-based litres and decrements days | source-verified |
| Scheduler / Night caller | `engine/automation.ts:638` calls `advancePowerNight` each night | source-verified |
| Persisted state / invariants | Fuel rounded to 0.01 L, floored at zero; ledger balanced through `utilities`/`cash` | source-verified |
| Observation / alert | `GENERATOR_LOW_RESERVE_NIGHTS=2` and outage notices | source-verified |
| Ledger / NAV / scoring | Fuel delivery posts once per outage night; `powerAvailable` gates automation effects | source-verified |

## Positive path

A purchased automatic-transfer generator satisfies `generatorUsable`; an outage of bounded length is carried without stopping automation, with one ledger debit per night and a low-reserve alert before depletion.

## Negative / guard path

`days=0,31`, fractional or non-finite values return `VALIDATION_ERROR` with pristine state; an out-of-fuel generator makes `powerAvailable` false so night automations do not run.

## Exact source citations

- `src/farmbench/engine/power-system.ts#reportGridOutage`, `#advancePowerNight`, `#generatorUsable`, `#powerAvailable`, `#MAX_OUTAGE_DAYS`
- `src/farmbench/tools/registry/operations.ts:969-991`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-39-1 (Medium):** `generatorUsable` (`:118-135`) returns false whenever `automationAssets` exists but contains no live `generator_auto_transfer` asset, even if `power.generatorKw>0`, `autoTransfer` and fuel are present. The prerequisite is a hidden state seam: an agent that seeds only the power record gets no backup and no specific enabling tool from the status read. Fix: derive `generatorKw` from installed assets when present, or emit `ENABLE_GENERATOR_AUTO_TRANSFER`.
- **L-39-2 (Low):** `reportGridOutage` stores `cause` verbatim (`:191`) without validating it against an event id or catalog; cosmetic but caller-controlled text enters persisted state.
