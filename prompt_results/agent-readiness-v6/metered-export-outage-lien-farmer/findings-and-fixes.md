# 104 — Findings and fixes

Evidence: source-verified unless noted. Runtime not re-probed.

## F104-02 (High) — Contract settlement + metered export pay the same kWh twice (up to 150%)

- **Evidence:** `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:765-907`): `meteredCents = kwhGenerated × buyPrice(8¢)` (:819), `revenueCents = max(floor, meteredCents)` (:828) posted to cash (:835-847), plus `exportKwh = 50% × kwhGenerated` credited to meter (:827,891-894 via `creditPowerExportMeter`). `settlePowerExport` then pays meter × 8¢ (`power-system.ts:52,575-595,666-678`). Both tools are public (`settle_energy_contracts` order 132, `diversification.ts:259-298`; export orders 132.4/132.5).
- **Impact:** economically exploitable; overstates energy-enterprise viability (payback published from annual revenue only, `energyPaybackYears` :378-381, ignores the second payment).
- **Exact fix:** in `settleEnergyContracts`, price only the non-export share in contract revenue, e.g. `meteredCents = round(kwhGenerated × (1-ENERGY_GRID_EXPORT_SHARE) × buyCentsPerKwh)` (keep the 40% floor against `annualRevenueCents`), so contract + export = 100% of generation value. Alternatively suppress the meter credit when contract revenue already paid full metered value — but the share fix preserves both tools' purposes.
- **Proposed regression (+):** one solar site, known `kwhGenerated=K`: settle contracts then export; assert total cash delta = `max(floor, K×8¢)` exactly once (contract part `(1-0.5)K×8` + export `0.5K×8`, or floor if higher) and meter returns to 0.
- **Proposed regression (−):** weak-resource year where floor wins: total = floor + export credit only if floor is defined as covering non-export share — assert the documented total, and double-settle attempts still return `ALREADY_SETTLED`.

## F104-01 (Medium) — Export settles during a grid outage when a generator carries farm load

- **Evidence:** `settlePowerExport` gates on `powerAvailable(state)` (`power-system.ts:624-634`), which is true with `gridUp=false` when generator usable + kW ≥ load (:215-224). Stage 2 requires pause; lat machinery-labor claims GRID_DOWN refusal during outages.
- **Impact:** agent can monetize the meter mid-outage; undermines outage strategy and meter-truth semantics (no grid to export to).
- **Exact fix:** in `power-system.ts#settlePowerExport`, refuse with `GRID_DOWN` when `power.gridUp === false` (seam present), independent of `powerAvailable`; update `diversification.ts#settlePowerExportTool` code mapping if needed (GRID_DOWN→PRECONDITION_FAILED already handled :134-139).
- **Proposed regression (+):** outage (gridUp=false, generator usable, load covered, meter>0): `sell_power_export` → PRECONDITION_FAILED/GRID_DOWN, meter intact; after grid restores, same call settles once.
- **Proposed regression (−):** no power seam (legacy): settlement unchanged; generator-off outage still refuses as today.

## F104-03 (Low) — Dead automation generator asset poisons a live infrastructure generator

- **Evidence:** `generatorUsable` (`power-system.ts:132-152`): if any `generator_auto_transfer` asset exists, requires one with `conditionPct>0`, ignoring infrastructure-generator state (`generatorInfrastructureFactor` :120-131, install via `infrastructure.ts:175-179`).
- **Impact:** narrow/residual form of prompt M104-02: farm with registered generator + worn-out automation generator loses backup power despite fuel/kW/autoTransfer record.
- **Exact fix:** in `generatorUsable`, return true when `generatorInfrastructureFactor(state)>0` and a generator was installed via either path; only apply the automation-asset liveness check when no infrastructure generator asset is registered. I.e. compute usable generators from both seams and require any live one.
- **Proposed regression (+):** infrastructure generator (condition 100, fuel>0, autoTransfer) + automation generator at condition 0: `generatorUsable===true`, `powerAvailable` follows load, outage night burns fuel.
- **Proposed regression (−):** only a dead automation generator (no infrastructure asset): still false; failed infrastructure generator still false via factor.

## Resolved prompt items — not re-reported as open

- **M104-01 (caller cause persisted verbatim): resolved.** `reportGridOutage` whitelists causes (`power-system.ts:268-283` → `'unclassified'`), tool echoes `ignoredArgs:['cause']` (`operations.ts:1039-1043`).
- **M104-03 (notice ids keyed by array length): resolved.** Pledge/release notices use persisted `nextCreditSequence` + `uniqueNoticeId` (`finance-credit.ts:85-90,833,934`).
- **M104-02 general form: resolved** (no automation asset / no generator-kind asset ⇒ usable from power record + infrastructure factor); residual narrow case is F104-03 above.
- Alias pair `sell_power_export`/`settle_power_export`: one shared handler/guard/settlement — money-safe (informational Low only).
