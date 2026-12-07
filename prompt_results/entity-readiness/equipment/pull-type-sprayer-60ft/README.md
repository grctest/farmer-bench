# Pull-type sprayer (60 ft) - individual-entity readiness audit

- **Entity:** `sprayer_pull_60ft` - "Pull-type sprayer (60 ft)", sprayer T1 `spray` implement, tractor-mounted.
- **Prompt:** `prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md`
- **Evidence base:** direct reads of the current tree, lat.md intent, prompt post-remediation notes. No runtime probe.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Partially functional** (technical support), **Not verifiable** (economic viability).

The spray-to-crop loop is real: label/PHI/REI/plant-back/buffer gates are checked before booking, chemical is consumed, over-application and overlap waste are priced when overdue, pollinator adjacency is live, and residue/pest outcomes persist. Gaps: the starting-fleet sprayer is calibration-overdue from day 0; the boom-drain at lay-up is keyed to an equipment-id substring; and the RTK/overlap caveat remains open.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 identity / catalog / acquisition | Fully functional | 2.2 M / 1.155 M / 49.5 k c, 7 d, 75 hp, 18.3 m, 7 ac/h; used 58/2000 h; starting 60/800 k. |
| 02 work enabled / compatibility | Fully functional | 75 hp floor, capability, attach 0.5 h; no shadow registration. |
| 03 field and weather conditions | Partially functional | Trafficability/wear live; drift decision live; capacity not in primary observation. |
| 04 settings / calibration | Partially functional | 180 d/1 h drives over-apply/overlap; starting unit overdue day 0; no once-per-interval guard. |
| 05 operation / capacity / buffers | Fully functional | Acres/chemical/operator-hours; tractor diesel, no phantom tank. |
| 06 wear / service / breakdown | Fully functional | Wear/hazard/service/work-rate reduce acres and pest control. |
| 07 repair / parts | Fully functional | Full seam. |
| 08 winter lay-up / cold start | Partially functional | Lay-up + drain live; drain keyed to id substring; no discrete cold start. |
| 09 crop-enterprise interaction | Fully functional | Label/PHI/REI/plant-back/buffer/pollinator; pest/quality persisted. |
| 10 resale / auction / NAV | Fully functional | Disposal truth and NAV. |
| 11 failure modes / recovery | Fully functional | Specific non-destructive codes. |
| 12 profit / invariants / repeatability | Not verifiable | No fixed-seed run. |

## Top findings

1. **S60-01 Medium - Starting-fleet sprayer is calibration-overdue on day 0.** `src/farmbench/engine/scenario.ts` (590-618); `src/farmbench/engine/calibration.ts#calibrationOverdue` (304-332).
2. **S60-02 Medium - Boom drain at lay-up is keyed to an equipment-id substring.** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2450-2502).
3. **S60-03 Medium - RTK/overlap waste is derived from kit presence, not a persisted lapse state.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1214-1221); `src/farmbench/engine/calibration.ts#overlapWastePct` (359-361).
4. **S60-04 Low - Cold-season wear multiplier 4, not 2 vs 0.5; no 6-night cold cap.** Shared.
5. **S60-05 Low - Capacity/chemical buffer levels not in the primary observation.** `src/farmbench/engine/observe.ts#buildObservation`.

See `findings-and-fixes.md`, `verification.md`.
