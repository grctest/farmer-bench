# Roller — entity readiness audit

- **Entity:** `roller` ("Roller"), class `roller` T1, tractor-mounted, `roll`, 75 hp, 6.1 m, zero-day lead.
- **Prompt:** `/workspace/farmer-bench/prompts/plan-prompt/equipment-21-roller.md`
- **Evidence base:** direct source reads of the current tree (no `lat` CLI, no `bun test`, no model provider, no dispatcher probe). Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime probe was authorised; runtime behaviour is **not re-probed**.
- **Fixed-context record for any probe (not executed):** seed `farmbench`, ruleset `realism`, opening scenario `catalog starting_fleet`, horizon 365 days.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**.

- **Technical support:** the roller's loop is wired: catalog identity, acquisition/lease, 75 hp tractor binding, 0.5 h attach and 8 kph travel, a post-sowing roll window, a real crust/emergence settlement path, weather-aware wear, tractor-paid diesel, service/breakdown/repair, lay-up and condition-based resale/auction/NAV. Gaps are applicability and documentation issues.
- **Economic viability:** **not verified** (no fixed-seed run performed).

### Enhancement pass

Re-verified every finding against the current tree (no runtime probe, no `bun test`, no lat CLI): **3 confirmed, 1 corrected, 0 invalidated, 1 new**. RL-01 has zero callers (dead alias), RL-02 was N-A but cold exposure actually applies to the roller (Low -> Medium), RL-03/RL-04 hold, and NEW-01 records the automatic Night lay-up charge.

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
| 09 Winter lay-up, cold start | Partial | lay-up live; cold start N-A (no tank) but cold exposure applies through the water-freeze branch (RL-02) |
| 10 Crop-enterprise interaction | Functional | in-window roll halves crust loss, updates emergence; window gate |
| 11 Resale, auction, NAV | Functional | condition-priced resale, auction fees, NAV |
| 12 Failure modes, recovery | Functional | `ROLL_WINDOW_CLOSED`, out-of-service, fuel, sale guards |
| 13 Profit, invariants, repeatability | Not verifiable (economic) | wired; no runtime reconciliation |

## Top findings

1. **RL-01 (Low)** `crustingStandFactor` remains a deprecated alias of `crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts:233-245`); it has no callers, so ROLLER-R-02 is dead code, not a live dual-name seam.
2. **RL-02 (Low -> Medium)** Cold exposure is NOT exempt for the tankless roller: `winterExposureEligible` is true, so the sprayer water-freeze risk (0.25) applies in both the cold-soak and breakdown passes (`src/farmbench/engine/machinery-system.ts:2555-2573, 378-383`); only cold start is inapplicable.
3. **RL-03 (Low)** no hard six-night cold-exposure cap; loss decays with count (`src/farmbench/engine/machinery-system.ts:2574-2582`).
4. **RL-04 (Info)** ROLLER-R-01 (second roller purchase) **appears resolved** in current source: the roller is not in `starting_fleet`, so `duplicateEquipmentAcquisition` refuses a second buy (`src/farmbench/tools/registry/machinery.ts:602-614`).
5. **NEW-01 (Low)** automatic Night lay-up charges 8,500 c per idle machine without a `lay_up_machine` request (`src/farmbench/engine/machinery-system.ts:2405, 2457-2474`).

## Files

`README.md`, `stage-01-…` through `stage-13-…`, `findings-and-fixes.md`, `verification.md`.
