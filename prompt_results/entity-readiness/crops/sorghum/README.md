# The sorghum-field farmer (FarmBench individual-entity audit)

Static, source-first audit of `prompts/plan-prompt/crops-06-sorghum.md` for the single
entity `sorghum` ("Sorghum (millet)"). Re-derived from the current tree on 2026-12-29.

## Verdict

**Fully functional** (all eight original findings implemented and verified on
2027-01-02; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)).

- **Technical support**: the core sorghum loop is present and traceable in source —
  catalog identity (`sorghum`, 70,000 seeds/ac, 10/38/1,300 GDD, 110 bu/ac, 450¢/bu,
  stubble/storage flags), soil/site pricing, 100 lb/ac N reference plus 145 kg/ha uptake
  baseline, the explicit shallow `WATER_STRESS_KY.sorghum = 0.65` selected by
  `waterStressCropIdFor` and consumed live through `etDeficitYieldFactor` /
  `etWaterQualityFactor`, 38 °C flowering-heat threshold, planting calendar with
  day-170 final planting, growth monitoring, harvest moisture/grading with 56 lb/bu and
  18% severe gate, spot sale settlement, storage spoilage-to-price, refusal/fallback and
  ledger/NAV/invariants. Eight findings keep it below fully functional: the sorghum
  harvest window is not enforced at settlement (F-04), the `ip_sorghum` programme is not
  crop-gated at settlement (F-01), sorghum is missing from the co-op/CSA/food-hub market
  channels (F-02), `CONTRACT_FALLBACK_FACTOR` is not applied to sorghum (F-03), the
  uptake baseline targets 120 bu/ac above the 110 bu/ac ceiling (F-05), whole-field and
  zoned planting-date penalties diverge (F-06), sorghum is absent from
  `RMA_CROP_PROFILES` so it cannot be insured and its day-170 prevented-planting
  calendar is never used (F-07), and the no-catalog fallback price is 500¢/bu instead
  of 450¢/bu (F-08, Low).
- **Economic result**: not computed. No fixed-seed 365-day dispatcher run was executed
  (runtime probing was not authorised). Source-derived cost/revenue terms exist and are
  wired, but neither one seed nor the scripted reference proves sorghum profitability.

## Provenance and evidence classes

- `source-verified` — every statement in the evidence matrices was checked against the
  current `src/` tree and `lat.md/` documentation on 2026-12-29.
- `committed-artifact` / `historical` — not relied on for current status.
- `runtime-probed` — none. No fixed-seed dispatcher probe, `bun test`, check chain, or
  live provider call was run.
- Fixed anchor for future evidence: seed `sorghum-audit-2026`, ruleset `realism`
  (`SPATIAL_DEFAULTS`), opening scenario `single-field dryland sorghum`, horizon `365`.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stages.md](stages.md)
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather.md](stage-04-weather.md)
- [stage-05-management.md](stage-05-management.md)
- [stage-06-planting.md](stage-06-planting.md)
- [stage-07-growth.md](stage-07-growth.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution.md](stage-09-harvest-execution.md)
- [stage-10-sale.md](stage-10-sale.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable.md](stage-12-unsellable.md)
- [stage-13-profit.md](stage-13-profit.md)

## Stage verdicts

| Stage | Verdict | Notes |
|---|---|---|
| 1 Identity, catalog, discovery | fully functional | `sorghum` catalog row, seed 70,000, 10/38/1,300, 110 bu/ac, 450¢/bu, stubble/storage |
| 2 Site and soil | fully functional | soil class, pH, trafficability, compaction, stone, mulch, rotation memory wired |
| 3 Nutrition | fully functional | uptake/export live; baseline now 110 bu/ac + 112 kg N/ha matching the 100 lb/ac reference (F-05) |
| 4 Weather and climate | fully functional | 38 °C ceiling, 0.65 Ky consumed live, flowering heat 38 °C, 42 °C kill |
| 5 Management practices | fully functional | interventions, no-till refusal, corn header covers sorghum |
| 6 Planting calendar | fully functional | window/optimum/day-170 live; one planting-date authority for whole-field and zoned (F-06); sorghum enrolls in insurance (F-07) |
| 7 Growth and monitoring | fully functional | stage ladder, GDD, stress readouts, `nextEnablingTool` |
| 8 Harvest timing | fully functional | moisture, shatter, drydown live; Sep 15–Oct 31 window enforced at settlement (F-04) |
| 9 Harvest execution | fully functional | header scope, combine settings, 56 lb/bu, 18% gate, grade persisted |
| 10 Sale economics | fully functional | spot + IP programme live; co-op/CSA/food-hub accept sorghum (F-02); fallback price 450 (F-08) |
| 11 Storage | fully functional | 13–13.5% safe band, drying, spoilage, mycotoxin, price channel live |
| 12 Unsellable / failed output | fully functional | spot fallback + sample grade live; contract fallback factor applies to sorghum (F-03); IP programme crop-gated (F-01) |
| 13 Profit, invariants, repeatability | fully functional | wiring complete; behaviour covered by the `crops-sorghum-impl` regression tests |
