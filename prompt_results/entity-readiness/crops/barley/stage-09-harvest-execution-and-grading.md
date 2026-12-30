# Stage 9 — Harvest execution and quality grading

## Scope

Matched grain header, calibrated combine, concave/fan/ground-speed windows;
`checkMachineConfigure`, `headerCoversCrop`, `COMBINE_SETTING_WINDOWS`,
combine rotor loss / cracked-grain dockage, `headerMismatchOutcome`,
`rockIngestionOutcome`; integer bushels at 48 lb/bu; 15% severe gate; grade,
protein, germination and DON persisted; `maltingBarleyQuality` (protein 9–12.5%,
moisture ≤13.5%, germination ≥95%, cumulative quality ≥0.75, DON rejection);
rejected work rollback.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `harvest_field` (combine settings, headerId), `checkMachineConfigure`, `get_machine_status`, `get_field_status`. |
| Reachable | pass | Combine/machine must exist and be calibrated (`calibrationOverdue` adds rotor loss); header coverage via `headerCoversCrop`; mismatch needs explicit acknowledgement. |
| Executed | pass | `applyHarvestCompletion` uses `combineLossFromSettings` (concave/fan/ground-speed), `checkMachineConfigure`/`COMBINE_SETTING_WINDOWS`, `headerMismatchOutcome` (18% loss + 5% dock), `rockIngestionOutcome` (25,000¢ + downtime), `harvestToInventory`. |
| Effective | pass (grading contract) | `maltingBarleyQuality` is called for whole-field and zoned barley; `grade` persisted = `worstGrade` of malting/quality/moisture and `sample` on PHI; protein from `barleyProteinPctFromNitrogen`; DON from `infectionPressure × leafWetness`; `fusariumRejected` forces `feed`. |
| Observable | partly broken | Lot readout exposes `proteinPct`, `germinationPct`, `donRiskPct`, `fusariumRejected`, grade, moisture; `get_storage_status` shows quality. But the malting decision uses field moisture (F-01) and seed-lot germination (F-02), so the readout is internally inconsistent with the stated spec. |
| Settled / durable | pass | Integer bushels (`harvestToInventory`, 48 lb/bu `test_weight_lb_per_bu`), lot persists across ticks; rejected work orders return error before mutation. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `harvest_field`, `checkMachineConfigure`, `get_machine_status` |
| Schema | fieldId, acres, `headerId`, `combineSettings.{concaveMm, fanRpm, groundSpeedKph}`, settings acknowledgment, `combineId` |
| Registration | `tools/registry/field-work.ts#fieldWorkToolEntries` → `registry-work-order-harvest.ts` |
| Availability | harvest window, mature stand, fuel, machine, operator |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion` → `harvest.ts#combineLossFromSettings`, `harvestToInventory` |
| Engine mutation | yield × quality × losses; grade; lot creation; test weight; `harvestReport`; `maltingGrade`; `proteinPct`; `germinationPct`; `donRiskPct` |
| Scheduler / Night | `scheduler/work-orders.ts`; Night grain shrink/grade aging |
| Persisted state | `lot.grade`, `lot.moisturePct`, `lot.testWeight`, `lot.germinationPct`, `lot.proteinPct`, `lot.harvestReport`, `lot.donRiskPct`, `lot.fusariumRejected`, `field.fieldHistory` |
| Observation / alerts | `readGrainLotQuality` → `proteinPct`, `maltingProteinBandPct`, `germinationPct`, `donRiskPct`, `fusariumRejected`, `safeStorageMoistureMin/Max`, `mycotoxinRiskIndex` |
| Ledger / NAV | harvest cost + lot book value; NAV |
| Evidence | `source-verified` |

## Checks and outcomes

- Combine settings: `combineLossFromSettings` implements concave <3 mm or fan
  >1200 rpm cracked grain, concave >20 mm / speed >7 kph / low fan rotor loss,
  caps 25% rotor loss / 0.5 cracked; `COMBINE_SETTING_WINDOWS` live in
  `machinery.ts`.
- Header/rock: `headerMismatchOutcome` (18% + 5% dock) and
  `rockIngestionOutcome` (25,000¢ + 2 days) wired into completion.
- Integer bushels, 48 lb/bu test weight (catalog), 15% severe gate via
  `assertLotSaleable`/`elevatorMoistureDisposition`.
- `maltingBarleyQuality` (source contract): protein 9–12.5%, moisture ≤13.5%,
  germination ≥95%, `cumulativeQuality ≥0.75`, DON risk ≥50 or
  `fusariumRejected` rejects → `feed`; otherwise `malting` with valueFactor.
- Discrepancy: `plans/new_info.md` says 11–13% protein (reject >13.5%) — not
  reconciled with source 9–12.5% (F-08).
- Rejected work: `applyHarvestCompletion` throws before mutation on invalid
  inputs (no lot minted); downstream settlement refusal returns zero without cash.

## Findings

- F-01 (High): field moisture used for the malting moisture gate.
- F-02 (High): harvest germination is the planted seed lot's value.
- F-05 (Medium): spot vs elevator/specialty malting claim paths disagree.
- F-06 (Low): inverted `valueFactor` formula.
- F-08 (Low): protein spec / stage-name / helper-name drift.
