# Planter (8-row) - individual-entity readiness audit

- **Entity:** `planter_8row` - "Planter (8-row)", planter T1 `plant` implement, tractor-mounted.
- **Prompt:** `prompts/plan-prompt/equipment-14-planter-8row.md`
- **Evidence base:** direct reads of the current tree, lat.md design intent, and the prompt's post-remediation notes. No runtime probe was authorised.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Original verdict -> enhanced verdict:** Partially functional (technical support), Not verifiable (economic viability) -> **Partially functional** (technical support), **Not verifiable** (economic viability) - unchanged.

The plant-to-stand loop is real: a `plant` order binds a tractor, consumes seed, advances acres at the published rate scaled by condition, and completion persists population/depth/stand with calibration-driven population error and emergence penalty; factory-option weight feeds compaction. Gaps: the starting-fleet planter is calibration-overdue from day 0; `clean_implement` is defined but unregistered and its fouling seam has no settlement consumer; `no_till_coulter` only adds weight.

**Enhancement pass:** 5 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01 the `calibration_kit` option is a no-op, NEW-02 `TYRES_UNCALIBRATED` is emitted for the planter but cannot be cleared). See `findings-and-fixes.md`.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 identity / catalog / acquisition | Fully functional | 1.8 M / 945 k / 40.5 k c, 0 d lead, 75 hp, 6.1 m, 5 ac/h; used 58/2000 h; starting 65/1 M. |
| 02 work enabled / compatibility | Fully functional | 75 hp floor, capability gate, attach 0.5 h; no shadow registration. |
| 03 field conditions | Partially functional | Trafficability/wear multipliers live; capacity not in primary observation. |
| 04 settings / calibration | Partially functional | 365 d/1 h planter routine drives stand; starting unit overdue day 0; no once-per-interval guard. |
| 05 operation / capacity / buffers | Fully functional | Acres capped by hours x rate; tractor diesel; seed debit at completion. |
| 06 wear / service / breakdown | Fully functional | Wear, hazard, service clocks, work-rate factor reduce acres. |
| 07 repair / parts | Fully functional | Quote, downtime, express/yard, skill gate, non-destructive rejection. |
| 08 winter lay-up / cold start | Partially functional | Lay-up live; no discrete cold-start failure; no 6-night cap. |
| 09 crop-enterprise interaction | Partially functional | Stand, population, compaction live; `no_till_coulter` has no no-till effect. |
| 10 resale / auction / NAV | Fully functional | Condition/hours pricing, auction settlement, NAV bucket. |
| 11 failure modes / recovery | Fully functional | Specific non-destructive codes with enabling tools. |
| 12 profit / invariants / repeatability | Not verifiable | No fixed-seed run. |

## Top findings

1. **P8-01 Medium - Starting-fleet planter is calibration-overdue on day 0.** `src/farmbench/engine/scenario.ts` (lines 590-618) builds starting machines without `calibrationDays`; `src/farmbench/engine/calibration.ts#calibrationOverdue` treats a missing stamp as never calibrated.
2. **P8-02 Medium - `clean_implement` is unregistered and its fouling seam is unconsumed.** `src/farmbench/tools/registry/machinery-logistics.ts` (lines 336-389, 395) defines the tool and helpers, but `cleanImplementToolEntry` is absent from `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`) and no settlement reads `implementFoulingPct`.
3. **P8-03 Medium - `no_till_coulter` grants no no-till behaviour.** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (lines 1126-1133) gives it only 250 kg weight and a price; `src/farmbench/engine/crop-completion.ts` (line 951) reads only `precision_seed_meter`.
4. **P8-04 Low - Cold-season wear multiplier is 4, not 2 vs 0.5.** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (line 181).
5. **P8-05 Low - Cold exposure has no 6-night annual cap (shared).** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.

See `findings-and-fixes.md` and `verification.md`.
