# Findings and fixes — feed-hazard auditor farmer (v3)

Severity-ranked, source-grounded findings from current code and seed-1 probes. There is no v1/v2 folder for this scenario, so every finding is **NEW**; overlap with sibling v3 audits is noted but each item was re-derived here.

## FH-1 — High — No pre-feed hazard visibility

**Finding.** The agent cannot see danger before feeding. `get_inventory` returns only `id, productId, quantity, unit, valueCents`; `buildObservation`'s `HerdObservation` carries only `id, speciesId, head, feedReserveKg, healthPct, waterReserveL, productUnits` (`src/farmbench/engine/observe.ts:502,691-695`), and `obs.alerts` was empty. `manage_livestock action=reserves` derives `feedQuality` from value per kg, not spoilage (`src/farmbench/engine/livestock-reserves.ts:52,273-277`), so a toxic but normally priced lot reads as quality 1.
**Fix.** Add `moisturePct`, `storageQuality`, `wetHoldingHours`, `mycotoxinRisk`, `feedHazardSuspect` to the `get_inventory` projection and `HerdObservation`; extend `reserveQualityReport` with optional assay inputs that override the price proxy; publish a distinct hazard alert.

## FH-2 — High — Catalog-feed hazard trigger is dead

**Finding.** `feedHazard`'s table has only four legacy ingredient strings (`src/farmbench/engine/livestock-depth.ts:197-239`); the tick passes catalog SKUs (`src/farmbench/engine/livestock-tick.ts:669-672`), always getting `Unknown ingredient`. Probe: `feedHazardTrigger('cattle-grain',600)` → `{triggered:false,message:'Unknown ingredient'}`; zero `FEED_HAZARD_LOT` notices across 730 simulated days. `feedHazardHealthFactor` and `feedHazardLotNotice` are unreachable from the live path.
**Fix.** Catalog-backed `feedHazard` keyed by `productId` plus a spoilage/moisture branch; pass a real assay into `feedHazardHealthFactor` instead of the `4/2` constants at `:674`; surface the notice through observation.

## FH-3 — High — Health cut depends on a hidden caller flag

**Finding.** `assessFeedHazard` applies an 8-point penalty only when `input['moldRisk']` is `moldy`/`suspect` (`src/farmbench/tools/livestock/registry-livestock.ts:372-380`); the lot's own spoilage is never read. Probe: same lot → no cut without the flag, health 96 → 88.5 with it. `moldRisk` is absent from the published tool schema (`src/farmbench/tools/input-schema-fallbacks.ts`).
**Fix.** Derive `moldRisk` from persisted lot spoilage; add the argument to the published schema; gate feed acceptance on a persisted per-lot hazard flag.

## FH-4 — High — Hazards not punished in NAV (perverse incentive)

**Finding.** Seed-1 365-day seasons: screening −5,894,995¢, hazard-fed (health 0) −5,818,156¢ — feeding hazards scored **76,839¢ better**. `valueFactor: 0.4` lowers debited feed value with no offsetting mortality/yield loss (`src/farmbench/tools/livestock/registry-livestock.ts:424-445`); scoring has no hazard/health bucket (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
**Fix.** Add health/survival settlement effects; make the value discount carry the avoided-loss debit; add a feed-safety lever to `get_profit_levers`.

## FH-5 — High — Condition drift and mortality do not follow hazard exposure

**Finding.** Hazard run ended condition 4.92 / head 12 vs screening 5.00 / head 12. The tick mortality rate has no healthPct term (`src/farmbench/engine/livestock-tick.ts:770-783`); `dailyMortality`'s health branch is in a superseded stub; sub-1 expected deaths are floored to zero daily (`src/farmbench/engine/livestock-reserves.ts:228-235`, `src/farmbench/engine/livestock.ts:234-236`); condition is recomputed from weight each phase (`src/farmbench/engine/livestock-tick.ts:692-698`).
**Fix.** Add a health term to tick mortality; accumulate fractional expected deaths before integer loss; keep a persistent hazard/health condition offset.

## FH-6 — High — No feed-lot quarantine

**Finding.** No quarantine/hold/dispose/replace tool exists. `sample_lot` is an IP-contract tool (`src/farmbench/tools/registry/markets-specialty.ts:414-459`): probe returned `UNKNOWN_PROGRAMME` and left the lot unchanged. Refusal is not an auditable, persisted action.
**Fix.** Add `manage_feed_safety` with `sample`/`hold`/`dispose`/`replace` on a persisted `lot.hazardAssay`/`lot.quarantined` seam; refuse held lots in feed and sale paths; publish held ids in observation.

## FH-7 — Medium — Mycotoxin path is sale-side only; citation drift

**Finding.** `mycotoxinRiskIndex` surfaces only in `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:663-669,918-919`), never pre-feed; grain temperature is hardcoded at 20 C / 25 C. `failedStorageSpoilageFactor` is in `src/farmbench/engine/infrastructure-assets.ts:283`, not `storage-logistics.ts` as the prompt/doc claims; the `SILO_HEATING_EVENT_PROPOSAL` is unimplemented.
**Fix.** Persist and surface lot assays pre-feed; drive grain temperature from weather; implement or remove the proposal stub; correct the lat.md symbol link.

## FH-8 — High — No profitability floor (external residual)

**Finding.** Both seed-1 strategies lose ~$59k, matching `lat.md/agent-readiness#Final remediation pass`. Requires external economic data/product decision, not an arbitrary constant.
**Fix.** Calibrate fixed-cost/yield bands so at least one fixed-seed strategy is profitable; document the chosen basis.

## FH-9 — Medium — No storage status/inspection action

**Finding.** `manage_storage` exposes only `estimate, prep_bin, enter_bin, dry, dry_batch, move` (probe), so the agent cannot query storage hazard state.
**Fix.** Add `action:'inspect'` returning per-lot mycotoxin/heating/shrink risk.

## FH-10 — Medium — Reserve quality is a price proxy

**Finding.** `reserveQualityReport`'s `feedQuality` is `feedQualityFromValue(valueCents/kg)` against `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` (`src/farmbench/engine/livestock-reserves.ts:52,55-69,273-277`); no moisture/toxin input, so "low feed quality" is price-driven and unenforceable.
**Fix.** Add assay inputs that override the price proxy and an explicit `hazardSuspect` alert.

## Cross-persona / sibling overlap (not copied)

- FH-2/FH-3 overlap v3 `ration-fcr-farmer` RF-3/RF-4 (dead catalog hazard trigger, hidden `moldRisk`); re-derived here with feed-hazard-specific probes (0 notices in 730 days, 96→88.5 health).
- FH-8 is the same cross-persona calibration residual recorded in `lat.md/agent-readiness#Final remediation pass` and the v3 ration sibling's RF-1.

## Verification commands used

- Tool discovery and helper probes: `/home/opencode/fhaudit/probe.ts`, `probe2.ts`, `probe4.ts` (Bun, seed '1', public dispatcher + direct pure-engine calls).
- 365-day strategy comparison: `/home/opencode/fhaudit/probe3.ts` (screen vs hazard). Probes were run from a tmpfs/on-disk copy of the current source because of transient EIO on the workspace mount; all cited symbols and line numbers were verified against the current `/workspace/farmer-bench/src` files via source reads.
