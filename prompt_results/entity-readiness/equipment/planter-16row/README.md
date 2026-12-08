# Planter (16-row) - individual-entity readiness audit

- **Entity:** `planter_16row` - "Planter (16-row)", planter T2 `plant` implement, tractor-mounted.
- **Prompt:** `prompts/plan-prompt/equipment-15-planter-16row.md`
- **Evidence base:** direct reads of the current tree, lat.md design intent, prompt post-remediation notes. No runtime probe.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Original verdict -> enhanced verdict:** Partially functional (technical support), Not verifiable (economic viability) -> **Partially functional** (technical support), **Not verifiable** (economic viability) - unchanged.

The T2 planter shares the (functional) plant-to-stand machinery of the 8-row planter, with a real T2 qualification gate and a 21-day lead that is horizon-checked. The 12.2 m / 9 ac/h capacity drives acres, and the missing no-till effect on `no_till_coulter` plus the unregistered `clean_implement` seam are the same defects as the 8-row unit. Because it is not in the starting fleet, the NEW-CAL-DEBT issue does not apply: a bought unit is stamped at purchase.

**Enhancement pass:** 5 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01 `calibration_kit` is a no-op, NEW-02 unclearable `TYRES_UNCALIBRATED`; both shared with the 8-row planter). See `findings-and-fixes.md`.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 identity / catalog / acquisition | Fully functional | 6.5 M / 3.4125 M / 146.25 k c, 21 d, 150 hp, 12.2 m, 9 ac/h; T2 gate; horizon check. |
| 02 work enabled / compatibility | Fully functional | 150 hp floor, capability, attach 0.5 h. |
| 03 field conditions | Partially functional | Trafficability/wear live; capacity not in primary observation. |
| 04 settings / calibration | Partially functional | 365 d/1 h drives stand; bought unit stamped; no once-per-interval guard. |
| 05 operation / capacity / buffers | Fully functional | Acres = hours x 9 ac/h scaled by condition; tractor diesel. |
| 06 wear / service / breakdown | Fully functional | Wear/hazard/service/work-rate reduce acres. |
| 07 repair / parts | Fully functional | Full repair seam. |
| 08 winter lay-up / cold start | Partially functional | Lay-up live; no discrete cold start; no 6-night cap. |
| 09 crop-enterprise interaction | Partially functional | Stand/compaction live; no-till coulter inert. |
| 10 resale / auction / NAV | Fully functional | Disposal truth and NAV. |
| 11 failure modes / recovery | Fully functional | Specific non-destructive codes. |
| 12 profit / invariants / repeatability | Not verifiable | No fixed-seed run. |

## Top findings

1. **P16-01 Medium - `clean_implement` is unregistered and the fouling seam is unconsumed.** Shared with the 8-row unit; `src/farmbench/tools/registry/machinery-logistics.ts` (lines 336-389, 395) vs `machineryToolEntries` in `src/farmbench/tools/registry/machinery.ts`.
2. **P16-02 Medium - `no_till_coulter` grants no no-till behaviour.** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1126-1133); only `precision_seed_meter` is read (`crop-completion.ts` line 951).
3. **P16-03 Medium - T2 qualification is a hard reachability prerequisite.** `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (lines 38-50); without `equipment_training` the 6.5 M c unit is refused.
4. **P16-04 Low - 21-day lead can exceed the benchmark horizon late in the year.** `src/farmbench/tools/registry/machinery.ts` (lines 959-975) refuses with `LEAD_TIME_EXCEEDS_HORIZON`; correct, but it means a late order is impossible.
5. **P16-05 Low - Cold-season wear multiplier is 4, not 2 vs 0.5; no 6-night cold cap.** Shared.

See `findings-and-fixes.md`, `verification.md`.
