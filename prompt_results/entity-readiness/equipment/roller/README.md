# Roller — entity readiness audit

- **Entity:** `roller` ("Roller"), class `roller` T1, tractor-mounted, `roll`, 75 hp, 6.1 m, zero-day lead.
- **Prompt:** `/workspace/farmer-bench/prompts/plan-prompt/equipment-21-roller.md`
- **Evidence base:** direct source reads of the current tree (no `lat` CLI, no `bun test`, no model provider, no dispatcher probe). Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime probe was authorised; runtime behaviour is **not re-probed**.
- **Fixed-context record for any probe (not executed):** seed `farmbench`, ruleset `realism`, opening scenario `catalog starting_fleet`, horizon 365 days.

## Overall verdict: Partially functional

- **Technical support:** the roller's loop is wired: catalog identity, acquisition/lease, 75 hp tractor binding, 0.5 h attach and 8 kph travel, a post-sowing roll window, a real crust/emergence settlement path, weather-aware wear, tractor-paid diesel, service/breakdown/repair, lay-up and condition-based resale/auction/NAV. Gaps are applicability and documentation issues.
- **Economic viability:** **not verified** (no fixed-seed run performed).

## Stage matrix

| Stage | Verdict | One-line reason |
|---|---|---|
| 01 Identity, catalog, discovery | Functional | one row, 700,000/367,500/15,750, 75 hp, 6.1 m, `roll` |
| 02 Acquisition, cash, lease, used | Functional | single debit, lease obligation, used condition 58; second buy refused (not in starting fleet) |
| 03 Work enabled, compatibility | Functional | roll needs mounted implement; 75 hp floor; attach/travel charged |
| 04 Best/worst field conditions | Functional | mud/frozen multipliers; trafficability gate |
| 05 Settings, calibration | Functional | no fake roller calibration kinds; tyres seam applies |
| 06 Operation, capacity, refuel | Functional | 6.1 m capacity; diesel pricing; dry tank pauses |
| 07 Wear, service, breakdown | Functional | formula, service interval, hazard, work-rate |
| 08 Repair and parts | Functional | downtime/parts/express/yard |
| 09 Winter lay-up, cold start | Partial / N-A | lay-up live; tankless implement exempt from cold soak |
| 10 Crop-enterprise interaction | Functional | in-window roll halves crust loss, updates emergence; window gate |
| 11 Resale, auction, NAV | Functional | condition-priced resale, auction fees, NAV |
| 12 Failure modes, recovery | Functional | `ROLL_WINDOW_CLOSED`, out-of-service, fuel, sale guards |
| 13 Profit, invariants, repeatability | Not verifiable (economic) | wired; no runtime reconciliation |

## Top findings

1. **RL-01 (Low)** `crustingStandFactor` remains a deprecated alias of `crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts:233-245`); ROLLER-R-02 stays open as a documentation/API drift item.
2. **RL-02 (Low)** cold-start/cold-exposure is not applicable to this tankless implement (`src/farmbench/engine/machinery-system.ts:2555-2560`).
3. **RL-03 (Low)** no hard six-night cold-exposure cap; loss decays with count (`src/farmbench/engine/machinery-system.ts:2578-2586`).
4. **RL-04 (Info)** ROLLER-R-01 (second roller purchase) **appears resolved** in current source: the roller is not in `starting_fleet`, so `duplicateEquipmentAcquisition` refuses a second buy (`src/farmbench/tools/registry/machinery.ts:607-613`).

## Files

`README.md`, `stage-01-…` through `stage-13-…`, `findings-and-fixes.md`, `verification.md`.
