# Verification

Audit date: 2026-12-28. Method: static source verification only.

## Explicit non-re-probe statement

**Runtime was not re-probed.** No fixed-seed dispatcher probe, test, lint, typecheck, `lat check`, full check or live provider was executed in this pass. There were no authorized probe commands and no call hashes to record. Every runtime/economic assertion in this report is a **source-derived expectation**, not an observed output.

## Source-derived checks performed

| Check | Method | Result |
|---|---|---|
| Cited engine/tool files exist | path resolution over `src/` | All present |
| Cited symbol anchors resolve | `rg` for each prompt anchor | All present (source-verified) |
| Dead / zero-caller seams | repository-wide `rg` for exported identifiers | `sprayResidueRefusal`, `recordBoomSpill`, `containBoomSpill`, `boomSpillContained`, `CLEANOUT_LABOUR_HOURS`, `CLEANOUT_WATER_LITRES` have 0 live `src/` callers |
| `lat.md` docs read | `lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `crop-operations.md`, `environmental-systems.md`, `compliance-trade.md` | Read |
| Catalog rows | `src/farmbench/catalog/data/equipment.json` | `sprayer_pull_60ft` (T1, 75 hp, 18.3 m, 7 ac/h, 2 200 000c), `sprayer_self_propelled` (T3, 36.6 m, 14 ac/h, 12 L/h, 400 L, 14 000 000c), starting fleet row `sprayer_pull_60ft` condition 60 |
| Opening fleet | `engine/scenario.ts#buildStartingState` | `winterExposureEligible: true`, fuel capacity via `fuelCapacityFor`, resale anchored to catalog |
| Ledger once-keys / balance | source inspection of `postLedgerEntry` calls in sprayer paths | Balanced legs; once-keyed postings |
| NAV coupling | `withRecomputedResale` on wear/fire/repair/cold | resale → `computeNav` |
| Anti-laundering | source inspection of outlets | residue wholesale not consulted (F-01), sale erases residue (F02) |

## Replay and year-boundary assertions (source-derived)

1. **Replay idempotency** — `postLedgerEntry(..., onceKey)` keys: `spill-contain:<machineId>:<onsetTick>`, `spill-cleanup:<machineId>:<onsetTick>`, `machine-fire-loss:<fireEventId>`, `machine-fire-cleanup:<fireEventId>`; `disposeRinsate` per-day machine id; `cleanSprayer` alreadyClean no-op; `repair_machine` `REPAIR_ALREADY_PENDING`. These should make replay a no-op.
2. **Year rollover** — `sprayerHygiene` is not year-scoped: `machines[]`, `contaminationByField`, `contaminationByMachine`, `storage[]` (absolute expiry ordinal), `rinsate[]` (FIFO 24) and `notices[]` (absolute 30-day window) all persist. `weedResistance.factor` persists while `sameModeStreak` resets by year. `field.herbicideCarryover` and `field.plantBackUntil*` persist.
3. **Resets that are intentional** — `field.sprayRateYearIndex` resets the per-season annual rate cap when it differs from the current year.
4. **Winter** — `laidUp`/`layUpYearIndex`/`layUpThroughYearIndex` stamp protects through the following spring; `machineLaidUpForYear` compares to `state.clock.yearIndex`; `drainSprayerForLayUp` clears boom residue when `lay_up_machine` is called.

## Authorized probes

None. The prompt's default instruction is not to re-probe runtime unless a minimal fixed-seed public-dispatcher probe is explicitly authorized; no authorization was supplied.

## Regression expectations (not executed)

- N1: `SPRAYER_UNCALIBRATED` notice + once-keyed waste posting + `overapplyPct=0.15`/`overlapPct=0.075` stamped; calibrated path absent.
- N2: `UNCLEANED_CHANGEOVER` without `uncleanOverride`; `recordContamination` (45 %, capped 0.2) with it; same-mode changeover permitted.
- N3: `LABEL_VIOLATION` blocks (PHI/REI/PLANT_BACK/BUFFER; strict adds wind/etc.), drift complaint seeded, REI override logs illness + violation.
- N4: `TANK_MIX_INCOMPATIBLE`/`EXPIRED_STOCK` refusals; override records `EXPIRED_STOCK_APPLIED` + `spray_label` violation; `storageEfficacyFactor` degrades aged stock.
- N5: breakdown → `outOfService`/`readyTick` + paused order + optional spill once-keyed settlement.
- N6: freezing night with no lay-up → `sprayerWaterFreezeRisk`/`machineColdExposureLossPct` condition loss; lay-up comparison 0.
- N7: rollover leaves residue/contamination/resistance/debt intact.
- N8: clean one machine recomputes field contamination; sale/auction erases machine residue (F-02) and auction leaks registration (F-07).
- N9: `resistanceStampAfterPass` / `crossFieldResistanceUplift` / `OFF_FARM_SPREAD_SCOPE` / `settleMachineSpills` once-key.
- P1–P3: paid upkeep (calibration/clean/notify), legal rinsate + repair, winter lay-up.

## Limitations

- No runtime evidence class appears in this report. Findings that require runtime confirmation (e.g., exact economic delta under a seed) are marked as source-derived expectations.
- Provisional magnitudes in the catalog (`estimate`/`low`) are treated as provisional.
