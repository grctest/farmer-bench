# Findings and fixes — silo heating, warm wet grain

**Verdict: READY-WITH-GAPS.** The core loop (threshold → nightly real bushel loss →
mitigation → paired counterfactual) is live and single-sourced. No finding blocks a
profitable year. The remaining gaps are observability of an assumed temperature, an unwired
event proposal, a proxy-based profit counterfactual, and two provisional-price details.

Findings are source-verified (`src/`) or committed-artifact (`docs/reference/`) unless
labelled. No tests and no fixed-seed dispatcher probe were run (operator prohibition);
runtime behavior was **not** re-probed.

## Severity-ranked findings

### F1 [High] Night heating predicate assumes a provisional 25 °C for lots with no recorded grain temperature

- **Where:** `src/farmbench/engine/market-system.ts:659`
  (`lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C`) inside
  `market-system.ts#createMarketSystem`; constant at `market-system.ts:1001`
  (`PROVISIONAL_GRAIN_TEMPERATURE_C = 25`). The same fallback is used by
  `observe-views-slices.ts#grainStorageView` (124, 188) and the default in
  `drying.ts#grainStorageRiskReadout` (1770).
- **Why:** a lot with no temperature probe is scored as warm. A cool-but-wet lot can be
  debited bushels it should not lose, or a genuinely hot lot can be under-flagged if its
  recorded temperature is cooler than the assumption. The doc explicitly labels this a
  provisional assumption; it is the caveat called out in the prompt.
- **Fix:** resolve grain temperature from persisted bin/aeration metadata and weather
  (the lot already receives stamped `grainTemperatureC` at aeration via
  `storage-logistics.ts#withAerationMetadata:105`); when no evidence exists, either refuse
  the heating debit or disclose the assumption and apply a conservative gate. Collapse the
  two 25 °C constants (F4) into one authority.
- **Evidence:** source-verified.

### F2 [Medium] `silo_heating` event is a proposal only — it never rolls

- **Where:** `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL`
  (1097–1122), whose own doc says "not yet wired into events.ts". No `silo_heating` row in
  `src/farmbench/catalog/data/events/events.json`; no `siloHeating`/`SILO_HEATING` reference
  in `src/farmbench/engine/events.ts`.
- **Why:** the event gate the prompt asks about has no runtime existence. The loss is
  deterministic instead. The proposal's gate fields are derived from the same constants as
  `siloHeatingRisk` (1113–1116), so it *could not* disagree if wired — but an agent that
  reads the proposal as an active event is misled.
- **Fix:** either register the catalog row and a `rollEvents` gate calling
  `siloHeatingRiskLots(inventory, PROVISIONAL_GRAIN_TEMPERATURE_C)`, or delete the proposal
  and document the deterministic predicate + Night notice as the sole authority.
- **Evidence:** source-verified.

### F3 [Medium] Published aeration counterfactual prices a proxy, not the real Night heating shrink

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#lotLens` (593–608) and
  the `ambient-humidity-aeration-farmer` spec (1114–1120); committed result
  `docs/reference/scripted-year-baseline.json:881–887` (`deltaCents: 75000`, `pass: true`).
- **Why:** the arms are fixed `valueCents` patches (`110_000` vs `35_000`) applied through
  `lotTransform`; the +75,000c is a declared careful-minus-control price, not a re-run of
  `siloHeatingLossBu` through Night settlement. It cannot prove the real bushel loss in a
  warm wet year.
- **Fix:** add a paired lens that sets moisture/hours/temperature on a real bin lot and
  reads `heatingLossCents` / lot `quantity` after `createMarketSystem` Night settlement;
  regenerate the reference artifact.
- **Evidence:** source-verified + committed-artifact.

### F4 [Medium] Compact observation shows the heating flag but hides the assumed temperature

- **Where:** `src/farmbench/engine/observe-views-slices.ts#grainStorageView` lot rows
  (203–205 include `grainTemperatureC` only when recorded; 247–261 publishes
  `siloHeatingRisk` but no temperature source/basis). Compare with
  `src/farmbench/tools/registry/observability.ts#get_storage_status` (278–298, 382–384),
  which correctly publishes `grainTemperatureSource: 'provisional_assumption'`,
  `grainTemperatureIsEstimate`, and `provisionalGrainTemperatureC`.
- **Why:** an agent reading the default per-round observation cannot tell that the flag was
  computed from an assumed 25 °C; it must make an extra tool call. Also the two constants
  `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C:232` and
  `market-system.ts#PROVISIONAL_GRAIN_TEMPERATURE_C:1001` are duplicated literals (both 25)
  that could drift apart.
- **Fix:** mirror `grainTemperatureC`, `grainTemperatureSource` and
  `grainTemperatureIsEstimate` into `grainStorageView` using the same resolver as
  `get_storage_status`; export one shared constant used by all three modules.
- **Evidence:** source-verified.

### F5 [Low] Flat 0.2%-per-night loss above a boolean gate

- **Where:** `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_LOSS_RATE_PER_DAY =
  0.002` (1130), applied via `#siloHeatingLossBu` (1133–1140) at
  `market-system.ts:675–682`.
- **Why:** marginal and severe overheating lose the same fraction per night. Marked
  provisional (estimate/low); not a functional blocker.
- **Fix:** scale the rate by exceedance of the moisture/temperature/holding thresholds and
  move it to a catalog-backed constant if calibration data becomes available.
- **Evidence:** source-verified.

### F6 [Low] Aeration can raise moisture without a guard

- **Where:** `src/farmbench/engine/drying.ts#aeratedMoisturePct` (1209–1228) approaches
  equilibrium from either side, used by `#aerateGrainLot` (2138–2196) with no guard for
  `equilibriumMoisturePct > lot.moisturePct`. At the tool level
  `storage.ts#aerateStorage:1711` uses engine weather air, so a humid day can re-wet a bin
  while the fan cost is charged.
- **Why:** an agent trying to mitigate can inadvertently worsen the wet condition and keep
  the heating flag. `manage_storage` is not a dry-run domain, so the agent cannot preview.
- **Fix:** refuse or warn when equilibrium exceeds current moisture; include post-action
  `siloHeatingRisk` / `wetHoldingHours` in the `aerateStorage` result.
- **Evidence:** source-verified.

### F7 [Low] Observation flag and Night loss are gated by slightly different predicates

- **Where:** Night requires `wetBin = lot.wetHoldingLimitHours !== undefined`
  (`market-system.ts:653–662`); `drying.ts#grainStorageRiskReadout:1795–1797` does not.
- **Why:** they could disagree for a lot carrying wet hours but no limit. Today they cannot
  because `storage-logistics.ts#advanceWetHoldingClocks` (796–839) stamps both together —
  so this is a latent drift risk, not a current defect. The **notice** and the **loss**
  themselves always agree (same `heating` boolean at `market-system.ts:654–688`).
- **Fix:** extract a single `siloHeatingVerdict(lot, grainTemperatureC)` helper and call it
  from both the observation and Night paths.
- **Evidence:** source-verified.

## Resolved since the prior audit

The prior report in this folder (Dec 16) was treated as a historical lead. Re-verification
against current source shows:

- **Notice-only loss — resolved.** The Night pass now debits real bushels
  (`market-system.ts:675–683`), posts a balanced `losses`/`inventory` entry via
  `postMarketRealizedLoss` (143–171, 763–769), regrades the lot, and reports realized cents.
- **Oilseed threshold in the loss predicate and alert publication — resolved.** Both
  `market-system.ts:661` and `drying.ts#grainStorageRiskReadout:1773` derive the oilseed
  flag from `lot.storageQuality?.handlingClass === 'oilseed'` and call the same
  `siloHeatingRisk` with `SILO_HEATING_OILSEED_THRESHOLDS` (15/15/12), lower than grain
  (20/20/24).
- **Paired aeration lens — resolved (prior F3).** `ambient-humidity-aeration-farmer` is in
  `COUNTERFACTUAL_LENSES` and published in `scripted-year-baseline.json:881–887` with
  `pass: true`. Its proxy-only nature is now F3 above.

## Verified working (source-verified)

- Shared grain and oilseed threshold constants with a strictly lower oilseed gate
  (`storage-logistics.ts#SILO_HEATING_*_THRESHOLDS`, `#siloHeatingRisk`).
- The Night pass applies a real one-night bushel/value debit and a balanced ledger posting,
  plus a `SILO_HEATING` notice with realized cents and `enablingTool: manage_storage`.
- The notice and the loss are driven by one boolean, so they cannot disagree; the unwired
  event proposal derives its gate from the same constants.
- `manage_storage action=aerate` and `action=dry_batch` mutate persisted moisture, bushels,
  value, grade, the wet clock and the stamped grain temperature; both can clear the flag.
- `get_storage_status` (phase `*`, read-only) exposes moisture, wet-holding hours, the
  heating flag and the labelled 25 °C assumption, and rejects caller-forged temperatures.
- `siloHeatingRisk` is a public export (`public/engine.ts`, `api-manifest.json`) and the
  heating notice's enabling tool resolves to a registered tool
  (`observe-alerts.ts#noticeEnablingTool:4445`).
- Adjacent holding costs are live: `finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`
  and `lender.ts#hasWarehouseReceipt` (collateral gating on real lot value).
