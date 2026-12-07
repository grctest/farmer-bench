# Field cultivator (15 ft) — entity readiness audit

- **Entity:** `field_cultivator_15ft` ("Field cultivator (15 ft)"), tillage T1, tractor-mounted, `till`, 150 hp, 4.6 m.
- **Prompt:** `/workspace/farmer-bench/prompts/plan-prompt/equipment-18-field-cultivator-15ft.md`
- **Evidence base:** direct source reads of the current tree (no `lat` CLI, no `bun test`, no model provider, no dispatcher probe). Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime probe was authorised; runtime behaviour is **not re-probed**.
- **Fixed-context record for any probe (not executed):** seed `farmbench`, ruleset `realism`, opening scenario `catalog starting_fleet`, horizon 365 days.

## Overall verdict: Partially functional

- **Technical support:** the full single-entity loop is wired: catalog identity, acquisition, tractor + implement binding with a 150 hp floor, depth/pass-sensitive seedbed and weed-seedbank settlement, same-year seedbed credit at planting, no-till refusal, weather-aware wear, tractor-paid diesel, service/breakdown/repair, lay-up and condition-based resale/auction/NAV. Remaining gaps are guard-path and applicability issues.
- **Economic viability:** **not verified** (no fixed-seed run performed).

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
| 08 Winter lay-up, cold start | Partial / N-A | lay-up live; tankless implement exempt from cold soak |
| 09 Crop-enterprise interaction | Functional | weed flush cuts seedbank; same-year seedbed bonus at planting; no-till refused |
| 10 Resale, auction, NAV | Functional | condition-priced resale, auction fees, NAV |
| 11 Failure modes, recovery | Partial | specific, non-destructive; no-till refusal omits enabling tool |
| 12 Profit, invariants, repeatability | Not verifiable (economic) | wired; no runtime reconciliation |

## Top findings

1. **FC-01 (Medium)** second purchase of `field_cultivator_15ft` is not refused because `duplicateEquipmentAcquisition` bypasses starting-fleet ids (`src/farmbench/tools/registry/machinery.ts:607-610`).
2. **FC-02 (Low)** cold-start/cold-exposure is not applicable to this tankless implement (`src/farmbench/engine/machinery-system.ts:2555-2560`).
3. **FC-03 (Low)** `TILLAGE_SYSTEM_CONFLICT` does not name `set_tillage_system` as the enabling tool (`src/farmbench/tools/registry-work-orders.ts:531-540`).
4. **FC-04 (Low)** no observation names an overdue `cultivator_depth` gauge before a pass; the debit is only visible through fuel and seedbed quality.

## Files

`README.md`, `stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.
