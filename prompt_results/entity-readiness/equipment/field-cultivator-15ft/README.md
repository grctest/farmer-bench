# Field cultivator (15 ft) — entity readiness audit

- **Entity:** `field_cultivator_15ft` ("Field cultivator (15 ft)"), tillage T1, tractor-mounted, `till`, 150 hp, 4.6 m.
- **Prompt:** `/workspace/farmer-bench/prompts/plan-prompt/equipment-18-field-cultivator-15ft.md`
- **Evidence base:** direct source reads of the current tree (no `lat` CLI, no `bun test`, no model provider, no dispatcher probe). Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime probe was authorised; runtime behaviour is **not re-probed**.
- **Fixed-context record for any probe (not executed):** seed `farmbench`, ruleset `realism`, opening scenario `catalog starting_fleet`, horizon 365 days.

## Overall verdict: Partially functional -> Partially functional

- **Technical support:** the full single-entity loop is wired: catalog identity, acquisition, tractor + implement binding with a 150 hp floor, depth/pass-sensitive seedbed and weed-seedbank settlement, same-year seedbed credit at planting, no-till refusal, weather-aware wear, tractor-paid diesel, service/breakdown/repair, lay-up and condition-based resale/auction/NAV. Remaining gaps are guard-path and applicability issues.
- **Economic viability:** **not verified** (no fixed-seed run performed).

**Enhancement pass:** 4 findings re-checked - 1 confirmed, 3 corrected, 0 invalidated, 0 new. FC-01's caller citations were stale (now `machinery.ts:952`/`:1731`); FC-02's "cold exposure not applicable" is wrong because starting and purchased machines carry `winterExposureEligible: true` (only fuel-based cold start is inapplicable); FC-04's gauge debit is disclosed by `CULTIVATOR_DEPTH_UNCALIBRATED` during the pass, so only pre-pass disclosure is missing. Catalog values were re-derived from current source; runtime not re-probed.

## Stage matrix

| Stage | Verdict | One-line reason |
|---|---|---|
| 01 Identity, catalog, acquisition | Functional (guard gap) | one row, 1,200,000/630,000/27,000, lead 0; second buy of a starting-fleet id allowed |
| 02 Work enabled, compatibility | Functional | till needs mounted implement; 150 hp enforced; 0.5 h attach |
| 03 Best/worst field conditions | Functional | mud/frozen wear and fuel uplifts; trafficability gate |
| 04 Settings, depth, calibration | Functional | depth/pass drive seedbed and weed flush; `cultivator_depth` seam live |
| 05 Operation, capacity, fuel | Functional | 4.6 m width drives capacity; tractor pays diesel; no phantom implement fuel |
| 06 Wear, service, breakdown | Functional | formula, service interval, hazard, work-rate live |
| 07 Repair and parts | Functional | downtime/parts/express/yard live |
| 08 Winter lay-up, cold start | Partial / N-A | lay-up live; cold soak applies via `winterExposureEligible`, fuel-based cold start does not |
| 09 Crop-enterprise interaction | Functional | weed flush cuts seedbank; same-year seedbed bonus at planting; no-till refused |
| 10 Resale, auction, NAV | Functional | condition-priced resale, auction fees, NAV |
| 11 Failure modes, recovery | Partial | specific, non-destructive; no-till refusal omits enabling tool |
| 12 Profit, invariants, repeatability | Not verifiable (economic) | wired; no runtime reconciliation |

## Top findings

1. **FC-01 (Medium)** second purchase of `field_cultivator_15ft` is not refused because `duplicateEquipmentAcquisition` bypasses starting-fleet ids (`src/farmbench/tools/registry/machinery.ts:607-610`).
2. **FC-02 (Low, corrected)** fuel-based cold start is not applicable to this tankless implement, but cold exposure *is* applied because the machine is minted `winterExposureEligible: true` (`src/farmbench/engine/machinery-system.ts:2557-2562`, `src/farmbench/engine/scenario.ts:600`).
3. **FC-03 (Low)** `TILLAGE_SYSTEM_CONFLICT` does not name `set_tillage_system` as the enabling tool in the work-order payload (`src/farmbench/tools/registry-work-orders.ts:531-540`; the contractor path does).
4. **FC-04 (Low, corrected)** the overdue `cultivator_depth` gauge is disclosed by `CULTIVATOR_DEPTH_UNCALIBRATED` while the pass runs (`src/farmbench/engine/machinery-system.ts:1307-1317`); only a pre-pass observation is missing.

## Files

`README.md`, `stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.
