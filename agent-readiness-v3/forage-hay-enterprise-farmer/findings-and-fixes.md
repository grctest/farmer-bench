# Findings and fixes — forage/hay enterprise farmer (v3 fresh audit)

Severity: **Blocker** = loop cannot complete; **High** = major mechanic wrong/inert or profitability blocked; **Medium** = uncalibrated/misleading or doc mismatch; **Low** = robustness/realism/polish. Every status was re-derived from current source and seed-1 dispatcher probes; v1/v2 line numbers were not trusted. v1 IDs S1–S10 and v2 N1–N3 are preserved for traceability; F1–F4 are new in v3.

## Severity-ranked findings (current state)

### S6a — High — still-open: lab RFV changes book value but not sale price

- **Intent:** `lat.md/crops.md#Forage enterprise` says lab results resolve after the shared latency and `lat.md/enterprise-economics.md#Chains and sale paths` requires quality to reach cash.
- **Evidence (seed 1):** a forage lot resolved `testedRfv: 58`; `src/farmbench/engine/forage.ts:369-381` revalued the inventory lot's `valueCents` (NAV effect) but never copied `testedRfv` to that inventory lot. `sell_forage` reads `const rfv = (lot as {testedRfv?: number}).testedRfv ?? 100` at `src/farmbench/tools/registry/markets.ts:1002`, so it is always 100 and sells at catalog 18¢/kg. Verified: post-test sale of 1,000 kg → `priceCentsPerKg: 18`, while the lot's book value is 6¢/kg. The tool description at `:952` ("adjusted by any recorded forage test RFV") is false.
- **Exact fix:** in `src/farmbench/engine/forage.ts:374-381`, spread `testedRfv: resolved.rfv` into the inventory lot update; or in `src/farmbench/tools/registry/markets.ts:979-1006`, look up the forage seam lot by `inventoryLotId` and read its `testedRfv`. Then price from that RFV/quality (with the catalog base as a floor) so two lots settle differently.

### F1 — High — NEW: bale work order can complete with no lot and no notice

- **Evidence (seed 1):** mow day 1; bale scheduled day 2 with windrow `{moisture 71, quality 92, rainHits 0, status:'curing'}`. `baleForage` returns `PREREQUISITE` (`src/farmbench/engine/forage.ts:408-412`) because the windrow is not `ready` and `rainHits < 2`, `qualityPct > 60`. `applyForageWorkOrderCompletion` (`:552-560`) returns state unchanged; the scheduler marks `WO-002` `complete`. Verified: `lots: 0`, windrow still `curing`, zero forage/bale notices.
- **Exact fix:** append a `FORAGE_BALE_BLOCKED` notice carrying `baled.code` when `baleForage` fails, and keep the order non-terminal (`proposed`/`active`) or return a `needs_reschedule` result so the agent can retry. Publish a `salvageEligible` flag in `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:109-125`).

### N2 — High — still-open: no profitability floor and no forage validity scenario

- **Evidence (seed 1, 365 days):** one profitable hay cycle (revenue 3,555,936¢) still ends `profitCents: -985,171`, cash 10,000,000¢ → 8,135,205¢, no bankrupt outcome. `src/farmbench/engine/scoring.ts#scoreFarmRun:419-454` computes the loss; nightly fixed costs in `src/farmbench/engine/finance-system.ts#createFinanceSystem` are uncalibrated. No forage-specific golden/reference scenario exists; `src/farmbench/runner/scripted.ts` never uses the forage seam.
- **Exact fix:** add a committed seed-1 forage reference scenario asserting positive hay-sale cash and a balanced ledger; calibrate fixed costs/forage yield with external economic data before adding a profitability floor. Tracked as open-by-design in `lat.md/agent-readiness.md#Final remediation pass`.

### S7 — Medium — still-open (partial): establishment/catalog inconsistencies

- **Partial fix verified:** `standCanBeCut` (`src/farmbench/engine/forage.ts:61-65,211-212`) now gates cuts on stand compatibility and allows bare fields, so a cut no longer ignores stand state entirely.
- **Still broken:** `grass_hay` and `corn_silage` are in `FORAGE_CROPS` (`:29-40`) but not in `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`) → unplantable while advertised in status bands. Bale tonnage uses `FORAGE_CROPS[].yieldKgHa` (`src/farmbench/engine/forage.ts:432-442`), not stand biomass. The forage profit lever gate (`src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:314-319`, called by `#visibleProfitOpportunities:481`) only fires for a planted forage stand, not the working bare-field mow.
- **Exact fix:** add the two crops to `CROP_IDS` + catalog files, or remove them from `FORAGE_CROPS`/status bands; derive tonnage from stand biomass with the band as a bare-field floor; widen the lever gate to `standCanBeCut` fields.

### S8 — Medium — still-open (partial): cut timing and cure calibration

- **Partial fix verified:** salvage bale at `rainHits >= 2 || qualityPct <= 60` (`src/farmbench/engine/forage.ts:408-412`) rescues rain-ruined windrows.
- **Still broken:** no forecast/trafficability gate in `manage_forage schedule` (`src/farmbench/tools/registry-work-order-forage.ts:43-67`); `advanceCuring` adds 9 moisture / −6 quality per rainy day (`:276-286`), and seed-1 day-1 cuts rose to 90% moisture and never reached the 18% target. Work-order completion happens in daytime phases before the enabling night's rain accrues (F1).
- **Exact fix:** gate mow on `forecastWeather` (`src/farmbench/engine/weather.ts#forecastWeather`) for the next 3 days; publish a `cutWindow`/`salvageEligible` hint; recalibrate drying/rain bands for the planted window.

### F2 — Low — NEW: capability gate uses catalog-wide machines

- `EQUIPMENT_OPERATIONS` includes forage ops (`src/farmbench/catalog/equipment.ts:22-24`) and catalog machines `forage_cutter`/baler carry them (`equipment.json:400,626-648`), but the activation gate builds `fleetCaps` from **all** catalog machines (`src/farmbench/tools/registry-work-order-activation.ts:522-533`) and only checks a capable *bound* machine for `spray`/`harvest` (`:539-560`). The seed-1 `starting_fleet` (`equipment.json:881-942`) owns no forage machine; a plain utility tractor activated mow and bale in the probe.
- **Exact fix:** build `fleetCaps` from `state.machinery.machines` joined to the catalog, or add a forage cutter + baler to `starting_fleet`.

### F3 — Low — NEW: lab-report letter routes to a non-existent tool

- `LETTER_TEMPLATES.lab_report.requiredAction = 'test_forage'` (`src/farmbench/engine/letters.ts:21`); `letterDispatchRequest` (`:245-264`) requires the routed tool name to equal it, but no `test_forage` tool exists — testing is `manage_forage {action:'test'}` (`src/farmbench/tools/registry-work-order-forage.ts:68-78`). The actual result arrives via `advanceForageNight`, independent of the letter. (`S6b` latency mismatch itself is FIXED: `letters.ts:12,23` imports the shared constant.)
- **Exact fix:** register a `test_forage` alias tool or change `requiredAction` to `manage_forage` and pass the lot id; clarify in `lat.md/crops.md#Forage enterprise` whether the letter carries the result or is advisory.

### F4 — Low — NEW: forage lot quantity not synced after sale

- `sell_forage` reduces the inventory lot through `sellSpotLot` (`src/farmbench/tools/registry/markets.ts:1007-1017`) but never updates `ForageLotRecord.quantityKg`/`depleted`. Verified: after selling, `manage_forage status` still reports the original `quantityKg: 201080, depleted:false`. `availableForageKg` (`src/farmbench/engine/forage.ts:643-654`) uses inventory quantity, so cover days stay correct.
- **Exact fix:** in `sell_forage`, after settlement, set the matching forage lot's `quantityKg` to the inventory lot's remaining quantity and recompute `depleted` via a new exported helper in `src/farmbench/engine/forage.ts`.

### N1 — Medium — FIXED (residual): both hay seams now have an outlet

- v2 claimed both the forage work-order seam and the instant `manage_pasture cut` seam minted unsellable hay. Current `sell_forage` settles both (verified for the forage lot; `manage_pasture cut` at `src/farmbench/tools/registry/field-work.ts:1085-1148` mints `productId:'hay'`). Residual: the two seams still use different mechanics (no curing/spoilage/lab/provenance on `manage_pasture cut`); optionally unify them.

## Current status of every v1/v2 finding

| ID | v1/v2 status | v3 status | Evidence (current) |
|---|---|---|---|
| S1 | Blocker, open | **FIXED** | Forage ops in `EQUIPMENT_OPERATIONS` (`equipment.ts:22-24`); `activate_work_order` → `OK`, WO `complete`, windrow minted (probe) |
| S2 | FIXED (v2) | **FIXED** | `runNightDomainPasses` calls `advanceForageNight` (`labor-system.ts:546`, owner :595, hired :927) |
| S3 | Blocker, open | **FIXED** | `sell_forage` (`markets.ts:944-1031`), catalog price, `sellSpotLot`, verified cash +18,000¢ / +3,555,936¢ |
| S4 | High, open | **FIXED** | `crop-completion.ts:1172-1174` early return; zero `CROP_SETTLEMENT_FAILED` notices, WOs complete |
| S5 | High, open | **FIXED** | `forage.ts:320-355` reduces `quantityKg` and calls `consumeInventoryQuantity`; verified 201,080→200,868 kg |
| S6a | High, open | still-open | RFV revalues NAV only; `markets.ts:1002` reads `testedRfv` from inventory lot (absent) → 18¢/kg regardless |
| S6b | Medium, open | **FIXED** | `letters.ts:12,23` uses shared `FORAGE_TEST_TURNAROUND_DAYS` |
| S7 | Medium, open | still-open (partial) | `standCanBeCut` added; `grass_hay`/`corn_silage` still not in `CROP_IDS`, lever gate narrow |
| S8 | Medium, open | still-open (partial) | salvage bale added; no forecast gate; seed-1 never reaches 18% target |
| S9 | Medium, open | **FIXED** | `forageCoverDays` uses `dailyForageAllowanceKgPerHead` (`livestock-nutrition.ts:32-41`) |
| S10a | FIXED (v2) | **FIXED** | Forage lever in `profit-opportunities.ts:46-51`, fallbacks express args |
| S10b | Medium, open | **FIXED** | Status publishes bands, `targetMoisturePct`, `cureAdvice`, `labTurnaroundDays` (`registry-work-order-forage.ts:103-164`) |
| N1 | Medium, open | **FIXED** (residual) | `sell_forage` sells both hay lot shapes; mechanics still diverge |
| N2 | High, open | still-open | 365-day seed-1 profit −985,171¢; no forage validity scenario |
| N3 | Low, open | **FIXED** | `dispatcher.ts#stripUndefinedValues:746`, `idempotencyKey:780`, validation envelope `:992` |

## Suggested fix order

1. F1 (observe/never silently lose a bale) and S6a (make quality/lab affect cash) — highest gameplay impact.
2. N2 — add the forage reference scenario and calibrate fixed costs/yields with external economics.
3. S7/S8 residuals (catalog reconciliation, forecast/cure calibration).
4. F2, F3, F4, N1 residual (realism, letter routing, bookkeeping, seam unification).
