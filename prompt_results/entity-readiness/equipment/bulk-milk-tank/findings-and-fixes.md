# Findings and fixes — Bulk milk tank (2000 L) (`bulk_tank`)

Ranking: **Critical** core-loop blocker/state corruption/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic/hidden state or material agent friction; **Low** localized schema/document/helper drift.

Every finding below was re-derived by direct reads of current `src/farmbench/**` on this re-run. No dispatcher probe, `bun test`, check chain or live model provider was run; no runtime success is claimed. Prior-report IDs are retained only where the gap re-verified in current source; gaps that no longer reproduce are listed as resolved.

Open counts: **Critical 0 / High 0 / Medium 3 / Low 3** (6 total).

## Open findings

### TANK-HEADROOM-OBS — Medium: Tank fill/headroom is absent from the primary observation and dairy-status surfaces

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`buildObservation` publishes only herd-level `tankTempC` (`src/farmbench/engine/observe.ts:284-290,534-540`) and `get_dairy_status` publishes temperature/cooler/dump share but no litres (`src/farmbench/tools/registry/animal-care.ts:1829-1853`). The 2,000 L fill/headroom is published only by `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:764-771`); the prior claim that it is absent from *all* status reads is resolved, but the primary planning surfaces still hide the buffer the prompt asks the agent to read before choosing a pickup interval.

**Fix:** Mirror `milkCapacityL`, `milkUsedL` and `bulkTankUsedL` into `src/farmbench/engine/observe.ts#buildObservation` (herd observation) and the `get_dairy_status` data map at `src/farmbench/tools/registry/animal-care.ts:1829-1853`.

- **Positive regression:** A 1,500 L tank reports capacity 2,000 L and 500 L headroom in the dairy observation before a pickup is scheduled.
- **Negative regression:** A tank with no collect reports 0 L used; a caller-supplied fill label never changes persisted litres.

### CAP-OBS — Medium: Advertised working width/capacity are absent from the public catalog projection

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:644-658`). The authority that builds work-order capacity does consume those fields (`src/farmbench/tools/registry-work-orders.ts:627-767`), so the planning input is live but invisible through the status read. A helper/field with no live reader is not a planning loop.

**Fix:** Add `workingWidthM`, `acresPerHour` and `workingSpeedKph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:644-658` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.

### USED-BASIS — Medium: Used purchase stamps the used price as the full-condition basis

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler stamps `fullConditionValueCents` from `used_price_cents` for a used unit, then books `realisticResaleValueCents` at condition 58, 2,000 h and the 25% haircut (`src/farmbench/tools/registry/machinery.ts:1118-1152`; `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is materially below the cash paid on the purchase tick. Source-derived arithmetic, not a runtime probe.

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1127-1129` and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.

### COLD-DESC — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`src/farmbench/tools/registry/machinery.ts:614`), but the handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:697-699`) and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1126`,`:1808`). Code is authoritative.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:614` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** The agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

### AUCTION-FEE — Low: The 7,500 c fee posts on failed settlement, not on relisting

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The prompt says the 7,500 c fee applies to a relist. Source posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:222-270`) while `relist_machine_auction` posts nothing and returns `relistFeeCents: 0` (`:369-465`). The tool description at `:33` states this explicitly. The amount still charges once per failed sale; only the action differs.

**Fix:** Prefer correcting the prompt wording. If the prompt is authoritative, move the posting into `relist_machine_auction` with a `feeAlreadyPaid` guard so it posts at most once.

- **Positive regression:** A reserve-failing auction debits exactly 7,500 c once and a later relist debits 0 c.
- **Negative regression:** A successful first auction posts no 7,500 c charge at any point.

### LAYUP-PATH — Low: Prompt-cited `applyMachineLayUp` symbol is not exported

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The prompt names `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, but the function is module-private (`machinery-system.ts:1582`). Only `MACHINE_LAY_UP_COST_CENTS` (`:1496`) and `MACHINE_LAY_UP_NOTICE` (`:1499`) are exported. The Night pass calls the private function at `:526`; the public `lay_up_machine` tool posts the same 8,500 c charge (`machinery-logistics.ts:1196-1272`). Spec-path drift, not a behavioural defect.

**Fix:** Update the audit spec reference to the exported `MACHINE_LAY_UP_COST_CENTS`/`MACHINE_LAY_UP_NOTICE` symbols or to the public `lay_up_machine` tool; no source change is required.

- **Positive regression:** An audit reading the cited symbol finds the live 8,500 c lay-up authority.
- **Negative regression:** No second lay-up charge authority is introduced to satisfy a stale path.

## Now-fixed / resolved (verified in current source)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. All are **source-verified**.

- **odom-drift — RESOLVED.** `lat.md/machinery-labor.md` now states that `applyMachineOdometer` runs in the unconditional Night pass; source confirms (`machinery-system.ts:1501-1526,524-529`). The 500 km service clock is live in every ruleset.
- **config-obs — RESOLVED.** `get_machinery_status` now publishes `configure`, `installedOptions`, `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`, `milkCapacityL`, `milkUsedL` and `bulkTankUsedL` (`tools/registry/machinery.ts:758-771`). The prior 'configured/dairy state absent from status' finding no longer reproduces.
- **no-till / trafficability gates — RESOLVED/live.** `TILLAGE_SYSTEM_CONFLICT` is raised at order creation (`tools/registry-work-orders.ts:363-374`) and `assertTillageSystem` runs in `engine/state/invariants-extra.ts:1829`; frozen ground pauses active orders (`machinery-system.ts:257-266,431-440`).
- **wear / service / breakdown / cold-soak — RESOLVED/live.** `applyMachineWear` uses min(5, hours × wearFactor × 0.1 × weatherWearMultiplier) (`machinery.ts:232-255`), cold wear factor 2 vs 0.5 and combined hazard cap 0.6 (`machinery-system.ts:372-428`), service at 100 h/500 km with 2% + 12,000 c (`machinery.ts:208-229,603-611`; `machinery-system.ts:1765-1880`), lay-up 8,500 c with a 6-night/8%-per-night cold-loss cap (`machinery-system.ts:1496,1582-1681,1688-1762`).
- **auction economics — RESOLVED/live.** `auctionRealisedGrossCents` applies condition/hours/age/±10% noise (`machinery.ts:1560-1616`) and 3% commission + 15,000 c transport in `auctionSettlement` (`machinery.ts:1711-1742`).
- **thermostat seam — RESOLVED/live.** `CALIBRATION_KINDS` now contains `thermostat` (180 d, 1 h) and `bulkTankCoolerCapacityCPerTick` multiplies cooler removal by `machineWorkRateFactor × (lapsed ? THERMOSTAT_LAPSE_CAPACITY_FACTOR 0.6 : 1)` (`dairy-operations.ts:266,279-313`). The formerly 'advertised but unwired' thermostat setting now changes cooling capacity; `dairyTankTick`, `tankDumpNotice`, `dumpedMilkLossCents` and the Night dump all have live callers (`livestock-tick.ts:549,569,1173-1179`).

Evidence classes: **source-verified** (direct read of current `src/farmbench/**`), **committed-artifact** (dated `lat.md/` design docs and catalog data), **historical** (prior stale claims, retained only where re-verified). **runtime-probed: none.**
