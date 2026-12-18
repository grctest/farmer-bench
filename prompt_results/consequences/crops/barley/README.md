# Consequence audit — barley (`barley`, spring type)

Scope: the `barley` stand (plant Mar 20–Apr 25, optimum Mar 25–Apr 10; 1,100 GDD at 4/28 °C; `stubble_crop`, `storage_sensitive`, `straw_yielding`), a preceding cereal stand, the malting/feed buyers (`coop_contract`, `spot_elevator`, `feed_mill`), and the bin/dryer.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for rotation/Fusarium and year-boundary claims |
| Realism variant | `realism_v1` for zone/weather seams |
| Repeat seeds | `2`, `3` (not executed; no runtime probe authorized) |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, dispatcher probe or provider ran. |

Evidence classes used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical** (prior reports read only as leads).

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** The engine settles the physical barley chain in the live zoned path (stand GDD, moisture, test weight, US-number grade, DON risk, wet-holding clock, Night shrink/heating, straw/residue, storage grade aging, paid drying/aeration, one-shot settlement keys). The malting-specific chain (N→protein spec, malting grade, harvest germination) exists only in the whole-field completion path, while the canonical opening is zoned, so in a standard run the malting contract has no reachable path. Germination decay is not persisted or priced on malting/feed lots.
- **Economic result: Not functional for the malting premium; functional for feed/grade/storage penalties.** A standard-opening barley lot cannot legitimately earn the 150 ¢/bu malting premium (contract path refuses with `MALTING_SPEC_REQUIRED`, and no zoned lot can grade `malting`). The feed/grade haircuts, moisture docks, drying fees, shrink and DON caps do apply. In the legacy whole-field path, `settle_elevator` can pay a malting premium on a `feed` lot from a frozen harvest report, which is a latent overpay rather than a reachable standard-run outcome.

Source-derived economics (catalog inputs, not realized): at the 95 bu/ac ceiling and 450 ¢/bu feed-bid reference, gross is 42,750 ¢/ac; the malting contract price is 450 + 150 = 600 ¢/bu (57,000 ¢/ac, a 14,250 ¢/ac premium); failed malting spec is 410 ¢/bu (38,950 ¢/ac); a feed grade haircut is 396 ¢/bu (37,620 ¢/ac); a sample haircut is 382.5 ¢/bu. Nitrogen at 55 ¢/lb costs about 9,700 ¢/ac for the 176 lb/ac pre-plant rate that reaches the 12.5% protein ceiling from a 20 lb/ac soil supply.

## Key structural facts

1. The canonical opening attaches two zones to the only field and says "Realism zones are unconditional" (`src/farmbench/engine/scenario.ts#buildStartingState:731`, `#attachRealismZonesToField:414-435`, `#buildOpeningStripZonesForField:322`). Planting and harvest therefore route through the zoned handlers (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:828`, `#createZonedHarvestWorkOrder:675`) and the scheduler fans D/E work out per zone (`src/farmbench/engine/scheduler/index.ts:2644-2706`). Whole-field completion is not reached on the opening field.
2. `maltingBarleyQuality`, `barleyProteinPctFromNitrogen` accumulation into `field.proteinInputs`, and harvest `germinationPct` exist only in `applyHarvestCompletion` / `applyFertilizerWorkOrder` (whole-field). `settleZonedHarvest` has no malting/protein/germination branch.
3. The 9–12.5% protein band is a single authority (`MALTING_PROTEIN_BAND_PCT`, `src/farmbench/engine/crop-quality.ts:1903`) consumed by grading, the specialty contract claim and observation. No 11.5–13.5% band remains in source.

## Coverage caveats

- No runtime probe was authorized; every claim is source-derived or committed-artifact. A source-derived path read cannot prove a dispatcher call succeeds.
- `barley` GDD (1,100 °C-days) is documented in `src/farmbench/catalog/data/crops/README.md:49` as above the packet-derived 750–861 °C-day range; that is a documented calibration gap, not a new finding.
- Seeds 2/3 and 730-day runs were not executed; year-boundary claims rest on the clock-only rollover in `src/farmbench/engine/clock.ts#advancePhase` and per-system persistence.
- Late-planting, shatter and bin-heating magnitudes are provisional extension-service estimates in source.
