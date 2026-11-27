# Stage 6 — Settings and calibration

Verdict: **Not functional** for the cutter. Calibration is a live machinery subsystem, but its closed kind list has no cut-height/blade setting and its consequence handler cannot price a flower setup breach.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower calibration kind or cut-height argument |
| Reachable | Fail | No machine kind to calibrate |
| Executed | Fail | `applyCalibrationConsequences` handles spray/plant/tyre classes only |
| Effective | Fail | No stem-quality consequence from a bad cut height |
| Observable and recoverable | Fail | No `MOWER_UNCALIBRATED`-style flower disclosure |
| Settled and durable | Fail | No priced consequence posts to the ledger |
| Repeatable and economical | Fail | No second calibrated cut cycle exists |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Calibration kinds are closed | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS:45` | Published spray/plant/tyre-style kinds; no flower cut height/blade | source-verified |
| Consequences are live but bounded | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:931` | Handles known kinds; no flower branch | source-verified |
| Machinery service interval is generic | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` | Hours-based cadence for catalog machines | source-verified |
| Configure gate validates options | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`, `#resolveFactoryOptions` | Validates factory option lists; no cut-height option for flowers | source-verified |
| Design docs list calibration | `lat.md/machinery-labor.md:11`, `lat.md/crop-operations.md:23` | Documents combine/planter calibration; no flower setup | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `calibrate_equipment` is generic; no flower kind is admitted by the schema or handler.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** Calibration handler resolves a catalog-applicable `kind`; flower kind absent.
4. **Engine mutation.** `applyCalibrationConsequences:931` would stamp a flower tolerance breach; it cannot.
5. **Scheduler / Night caller.** No flower work order reaches a calibration-checked machine.
6. **Persisted state + invariants.** No flower calibration stamp is written or validated.
7. **Observation / alert.** No pre-cut bad-setting disclosure is possible.
8. **Ledger / NAV settlement.** No priced quality loss is posted.
9. **Exact symbols / evidence class.** All rows **source-verified** except the design-doc row (**committed-artifact**).

## Findings

FCUT-10 (Medium). Fix: add a `flower_cut_height`/blade kind at `calibration.ts#CALIBRATION_KINDS:45` and a priced consequence in `machinery-system.ts#applyCalibrationConsequences:931`, disclosed through `buildObservation:2280` before acreage is cut. See `findings-and-fixes.md`.
