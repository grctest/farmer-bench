# Stage 9 — Operator duties and engine interactions

Scope: verify operator work reaches crop/inventory/machinery state and observation discloses blocked bindings. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Planting/spray/harvest | `fieldWorkToolEntries`, `operatorQualifiedForOperation` (`scheduler/index.ts:280-393`) | source-verified | qualified binding changes crop state |
| Hauling changes inventory | `crop-haul.ts`, haul settlement tools | source-verified | lots move through sale/haul path |
| Machine setup/calibration | `checkMachineConfigure` (`machinery.ts`), `calibrationOverdue` | source-verified | gates machine setup |
| Cold-start delay | `machinery-system.ts:320,1727`, `scheduler/machine-capability.ts:235` | source-verified | first-job risk (OPE-04) |
| Observation disclosure | `buildObservation` (`observe.ts`), `get_worker_exposure` | source-verified | skill/certs/specialty/fatigue/hours/wage/no-show/calibration |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | field-work, scheduler, machinery, observation tools |
| Registration / availability | respective registries, single entries |
| Handler | dispatcher → scheduler gate → engine mutation |
| Engine mutation | crop/inventory/machinery state changes |
| Scheduler/Night caller | `createLaborSystem` and crop settlement Night passes |
| Persisted state / invariants | field/inventory/machinery state survive ticks |
| Observation / alert | blocked binding has visible reason and enabling tool |
| Ledger/NAV settlement | normal crop/lot sale path |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-04 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: qualified operator completes a haul and inventory lots increase.
- Negative: blocked spray binding reports which cert is missing and names `manage_workforce certify`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-04`. No runtime provider or full suite was run.
