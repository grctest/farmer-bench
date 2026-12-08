# Bulk milk tank (2000 L) - individual-entity readiness audit

- **Entity:** `bulk_tank` - "Bulk milk tank (2000 L)", specialist T1 `construct` asset.
- **Prompt:** `prompts/plan-prompt/equipment-13-bulk-milk-tank.md`
- **Evidence base:** direct reads of the current tree (`src/farmbench/...`, `src/farmbench/catalog/data/equipment.json`), lat.md design intent, and this prompt's post-remediation notes. No runtime probe was authorised; `bun test` and the check chain were not run.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Partially functional** (technical support), **Not verifiable** (economic viability).

The milk -> tank -> cooling -> graded dump -> ledger-loss loop is wired end to end in current source, and the thermostat calibration seam is live. The tank is not, however, complete: a bought tank arrives thermostat-overdue (0.6 cooler capacity), the primary observation omits fill/headroom, and used purchases bypass the catalog lead. Economic viability of one tank cannot be established without a fixed-seed run, which was not authorised.

**Enhancement pass:** original verdict -> enhanced verdict: **Partially functional -> Partially functional** (no change). Re-derived from current source: 6 confirmed, 1 corrected (BT-03 Medium -> Low: used-immediate is a documented global rule), 0 invalidated, 2 new Low findings (repeat calibration re-charges; no discrete cold-start failure/retry). Runtime not re-probed.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 identity / catalog / acquisition | Partially functional | Catalog, prices, 14 d lead and used condition/hours correct; used bypasses lead; no thermostat stamp at purchase. |
| 02 work enabled / compatibility | Fully functional | `bind_tank` binds a delivered, serviceable tank; 2,000 L gate enforced at collection. |
| 03 best / worst conditions | Partially functional | Ambient conduction + weather wear live; primary observation omits headroom. |
| 04 settings / targets / calibration | Partially functional | 3/4/9 C thresholds and 0.6 thermostat lapse live; recalibration has no once-per-interval guard. |
| 05 operation / buffers / energy | Partially functional | Buffer, TANK_FULL, pickup and dump loss live; no per-tick power cost. |
| 06 wear / service / breakdown | Fully functional | Wear formula, hazard cap, service clocks and work-rate factor all feed cooling. |
| 07 repair / parts | Fully functional | Quote, downtime, express/yard split, skill gate, non-destructive rejection. |
| 08 winter lay-up / cold start | Partially functional | Lay-up and exposure loss live; no discrete cold-start failure/restart and no 6-night annual cap. |
| 09 dairy-enterprise interaction | Fully functional | Milk kg -> units -> tank -> dump -> loss ledger; full tank blocks collection. |
| 10 resale / auction / NAV | Fully functional | Condition/hours/age pricing, auction settlement, NAV bucket, lease zero-equity. |
| 11 failure modes / recovery | Partially functional | Codes specific and non-destructive; headroom not disclosed in the primary observation. |
| 12 profit / invariants / repeatability | Not verifiable | Source loop coherent; no fixed-seed 365-day reconciliation performed. |

## Top findings

1. **BT-01 Medium - A new bulk tank arrives thermostat-overdue.** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` stamps only plant/spray/harvest kinds, so `bulk_tank` (capability `construct`) gets no `thermostat` stamp; `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` then applies `THERMOSTAT_LAPSE_CAPACITY_FACTOR` (0.6) from day 0.
2. **BT-02 Medium - Primary observation omits tank fill/headroom.** `src/farmbench/engine/observe.ts#buildObservation` publishes only `tankTempC`; capacity is visible only through `manage_dairy action=get_dairy_status`.
3. **BT-03 Low - Used tank bypasses the 14-day lead.** `src/farmbench/tools/registry/machinery.ts` (`const leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`, line 882) makes a used purchase immediate; this is the documented global used-market rule, so it is prompt drift rather than a tank defect.
4. **BT-04 Low - Cold exposure has no 6-night annual cap.** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` applies diminishing-return loss without the prompt's six-night ceiling.
5. **BT-05 Low - `storageCapacityAvailable` is not the milk buffer.** `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` serves grain/structure storage; milk capacity is `bulkTankOccupancyLitres` (`src/farmbench/engine/dairy-operations.ts`). Prompt drift, not a defect.

See `findings-and-fixes.md` and `verification.md` for detail.
