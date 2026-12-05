# 63 Findings and fixes

## M-63-1 (Medium, still open, refined) Blowout auto-order proposed/unbound; notice overstates queue
Evidence: agronomy-field-weather.ts:219-232 createWorkOrder(construct, repair_tile) no machine/operator → work-orders.ts:568-576 machineId/operatorId null, status proposed; activation needs activate_work_order caller bindings + construct-capable fleet (machine-capability.ts:359). Direct repair_tile recovery exists and completes bound order (infrastructure.ts:961-985) — so throttle persists only until direct repair or activation, indefinitely if cash insufficient.
Fix: on blowout, either (a) create order already reserved with state-derived machine/operator (loader/tractor + qualified operator) or (b) rename notice/message to "repair needed: call repair_tile or activate_work_order <id>" and include order id in notice + observe alert data. Keep direct-tool completion dedupe.
Regression +: blowout on seeded storm day → notice contains order id + enablingTool; activate_work_order binds and completion restores coeff to pre-blowout×condition.
Regression −: direct repair_tile first → bound order complete with repairCostCents 0, single ledger charge total = one repair cost; second repair_tile → NO_BLOWOUT, no charge.

## N63-1 (High) Free maximum design: cost independent of coefficient/spacing/depth
Evidence: field-work.ts:1307 installCost forced DEFAULT; tile-drainage.ts:143-157 cost=acres×that rate; bounds coeff≤50 (tile-drainage.ts:91).
Fix: price from design (e.g. cost ∝ coeff/spacing or published per-design table in catalog); or fix coefficient server-side to DEFAULT and reject/ignore caller coeff with ignoredArgs. Simpler acceptable: ignore spacing/depth/coeff caller values (use DEFAULT_TILE_SYSTEM) and echo ignoredArgs.
Regression +: coeff 50 design → cost > coeff 12 cost by published formula (or both = default design installed).
Regression −: coeff 999 → VALIDATION_ERROR (bounds) unchanged cash.

## N63-2 (Medium) Caller fractions overwrite field drainage state at install
Evidence: field-work.ts:1320-1385 fresh seam from caller/defaults, drops prior fractions/outlet/assetService.
Fix: merge: start from existing field.drainage fractions when present; only use caller fractions if seam absent; never accept tileCondition/waterwayCondition from caller (derive 1.0 new-install, echo ignored).
Regression +: untiled field wetSpotFraction .3 pre-seeded → install (no fraction args) retains .3 ponding behavior.
Regression −: caller wetSpotFraction=0 on .3 field → retained .3 (or explicit override documented+ignoredArgs), condition not caller-set.

## N63-3 (High) Tile capital excluded from NAV (unlike registered infrastructure)
Evidence: install posts structures ledger (field-work.ts:1354) but scoring.ts:584-590 structures = state.structures + infra awards + manure; no tile term (grep scoring tile: none); no tile resale.
Fix: price tile in computeDetailedNav: basis = acres×installCostCentsPerAcre (persist actual paid cost on TileSystem), ×condition, minus blowout write-down (repair cost while blown); add tileNavCents sub-bucket inside structures (audit mirroring infrastructureAssetNavCents). Or create a structures[] entry at install.
Regression +: install on 10ac → NAV drop ≈ maintenance only (cash→tile asset), not 950k cents.
Regression −: blown tile → NAV write-down by repair-cost basis; repaired → restored; untiled farm NAV bit-identical (golden-neutral absent seam).

## N63-4 (Low) get_drainage_status misreports percents/probability/enablingTool
Evidence: infrastructure.ts:888-911 tileConditionPct undefined→1 (cf observability.ts:2387 correct ×100), waterwayConditionPct raw fraction, untiled blowoutProbability>0, always enablingTool repair_tile, omits outletControl/outletSetDay in prob.
Fix: mirror observability math; gate prob/enablingTool on tileInstalled && tileBlowout; pass outletControl/setDay like blowoutProbabilityForField.
Regression +: new tile undefined condition → tileConditionPct 100; waterway .7 → 70.
Regression −: untiled field → blowoutProbability 0, enablingTool install_tile.

## N63-5 (Low) Repair cost divorced from installed design; phase `*` listing vs Night lock; manage_water metadata
Evidence: applyTileBlowout default system (tile-drainage.ts:569-585,559-566); install_tile phase '*' (field-work.ts:1262) vs dispatcher Night mutation lock (dispatcher.ts:1207-1227); registry action manage_water vs arg actions (water-operations registry:89 vs :32-42).
Fix: repair cost = 8% × field.tile.installCostCentsPerAcre (persist paid design cost); set install_tile phase 'M/A/E'; align tool.action metadata or document arg-action enum in description/schema descriptor.
Regression +: custom-cost tile blowout → repair cost 8% of its design cost in both auto-order effectData and direct tool.
Regression −: Night install_tile call → PHASE_NOT_ALLOWED with enablingTool naming M/A/E (availableToolsForState also excludes at Night if phase changed).
