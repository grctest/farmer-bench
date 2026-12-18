# Stage 7 - Profit

## Assessment

- **The channel is real for whole-field stands (source-verified).**
  `infectionPressure` raises the disease factor in
  `agronomy.ts#createAgronomySystem` (lines 1743-1750), which lowers the day's
  `pestQuality`; that quality folds into `cumulativeQuality`
  (`phenology.ts#dailyQualityProduct`) and harvest derives biological yield
  from it (`yield.ts#biologicalYield`). Harvest then prices the profile again:
  `diseaseSeverityYieldFactor` for corn/soybean (lines 1189-1213), fusarium
  timing for wheat/barley, potato blight timing, and Sclerotinia for dry
  bean/sunflower (`crop-completion-harvest.ts`, lines 1091-1224), with
  `pestSettlementEconomics` booking the profile's cost/efficacy at the catalog
  crop value (lines 1389-1398). Fungicide cost, scouting cost, yield loss and
  grade all trade off in ordinary ledger terms.
- **The shipped path does not reach that channel (N1, source-verified).**
  Zoned harvest (`crop-zone-commit.ts#settleZonedHarvest`) reads disease
  telemetry that zone stands never receive and has no corn/soybean/potato
  disease branch. Since every opening field carries zones
  (`lat.md/spatial-realism.md` line 3; `scenario.ts#buildOpeningStripZonesForField`)
  and planting/harvest fan out per zone, the wetness-aware edge is mostly
  cosmetic on the default path until N1 is fixed.
- **The alert's profit lens is a fixed proxy (N4, source-verified).** The
  observation fan-in calls `pestObservationAlerts(state)` without a catalog,
  so the economic threshold uses `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE`
  (100,000 c/ac) rather than the crop's own value.
- **No 365-day agent run was executed in this audit.** The only committed
  year-long artifact is a scripted, non-agent driver
  (`docs/reference/scripted-year-baseline.json`): seeds 1-3 all end
  unprofitable (`-23,045,970`, `-27,508,202` and `-16,597,981` cents) with
  `harvestedCropLots: 0` - **committed-artifact** evidence that says nothing
  about a wetness-aware disease strategy, because no crop was harvested.
  Reference seeds being unprofitable is a baseline fact, not a verdict on this
  lens.
- Without a fixed-seed run there is no measured reward for wetness-aware
  control or penalty for neglect. The mechanism is honest in source; its
  profit consequence on the shipped path is **not established**.

## Assessment of the edge

The edge is weather-keyed timing: spray when wetness is building and the
stage is susceptible. The pieces exist, but the agent currently gets pressure
after it is priced (M1), a forward alert that cannot fire (N3), a scout
treatment gate that can block a justified early spray (N3), and a default
zoned harvest that bypasses the disease settlement entirely (N1). Fixing N1
and M1/N3 is what would make the profit question answerable.
