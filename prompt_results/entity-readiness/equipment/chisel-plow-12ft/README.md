# Chisel plow (12 ft) — entity readiness audit

- **Entity:** `chisel_plow_12ft` ("Chisel plow (12 ft)"), tillage T1, tractor-mounted, `till`, 150 hp, 3.7 m.
- **Prompt:** `/workspace/farmer-bench/prompts/plan-prompt/equipment-17-chisel-plow-12ft.md`
- **Evidence base:** direct source reads of the current tree (no `lat` CLI, no `bun test`, no model provider, no dispatcher probe). Every claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime probe was authorised, so runtime behaviour is **not re-probed**.
- **Fixed-context record for any probe (not executed):** seed `farmbench`, ruleset `realism`, opening scenario `catalog starting_fleet`, horizon 365 days. Recorded so a future authorised probe is reproducible; it is not evidence here.

## Overall verdict: Partially functional

- **Technical support:** the single-entity loop is wired end to end in source: catalog identity, yard acquisition, tractor + implement binding with a 150 hp gate, depth/pass-sensitive soil settlement, no-till refusal, weather-aware wear, tractor-paid diesel, service/breakdown/repair, lay-up, and condition-based resale/auction/NAV. Guard-path and applicability gaps remain (see findings).
- **Economic viability:** **not verified.** No fixed-seed run was performed; no claim is made about profitability.

**Enhancement pass:** original verdict -> enhanced verdict: **Partially functional -> Partially functional** (no change). All five findings re-derived from current source and confirmed (CP-01 line numbers updated); one new Low finding added (the plow uses 8 kph travel but 6 kph planner defaults because `working_speed_kph` is null). Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed.

## Stage matrix

| Stage | Verdict | One-line reason |
|---|---|---|
| 01 Identity, catalog, acquisition | Functional (guard gap) | one catalog row, correct prices/lead; used/lease paths live; second buy of a starting-fleet id is allowed |
| 02 Work enabled, compatibility | Functional | till needs a mounted implement; 150 hp floor enforced; 0.5 h attach charged |
| 03 Best/worst field conditions | Functional | mud/frozen wear and fuel uplifts live; trafficability gate refuses |
| 04 Settings, depth, calibration | Functional | depth/pass drive seedbed, residue, compaction, weeds; `cultivator_depth` seam live |
| 05 Operation, capacity, fuel | Functional | 3.7 m width drives capacity; tractor pays 120¢/L + 15¢ delivery; no phantom plow fuel |
| 06 Wear, service, breakdown | Functional | wear formula, service interval, breakdown hazard, work-rate factor live |
| 07 Repair and parts | Functional | downtime/parts/express/yard paths live |
| 08 Winter lay-up, cold start | Partial / N-A | lay-up live; tankless implement is exempt from cold soak; no hard 6-night cap |
| 09 Crop-enterprise interaction | Functional | failed stand cleared; residue/compaction/seedbed persisted; no-till refused |
| 10 Resale, auction, NAV | Functional | condition-priced resale, 3% + transport, NAV counts machine |
| 11 Failure modes, recovery | Partial | codes specific and non-destructive; no-till refusal omits `enablingTool` |
| 12 Profit, invariants, repeatability | Not verifiable (economic) | invariants/tick/ledger wired; no runtime reconciliation performed |

## Top findings

1. **CP-01 (Medium)** second purchase of `chisel_plow_12ft` is not refused because the starting-fleet bypass in `duplicateEquipmentAcquisition` returns false for ids in `starting_fleet` (`src/farmbench/tools/registry/machinery.ts:607-610`).
2. **CP-02 (Low)** the cold-start/cold-exposure stage is not applicable to this tankless implement; `applyMachineColdExposure` skips machines with no `fuelTankL` and no `winterExposureEligible` (`src/farmbench/engine/machinery-system.ts:2555-2560`).
3. **CP-03 (Low)** prompt drift: the prompt states cold-season wearFactor 2; current source uses `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`, consumed at `machinery-system.ts:449-450`).
4. **CP-04 (Low)** the no-till refusal `TILLAGE_SYSTEM_CONFLICT` does not name `set_tillage_system` as an enabling tool (`src/farmbench/tools/registry-work-orders.ts:531-540`).
5. **CP-05 (Low)** there is no hard "6 nights per year" cold-exposure cap; loss decays with `coldExposureCount` instead (`src/farmbench/engine/machinery-system.ts:2578-2586`).

## Files

`README.md`, `stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.
