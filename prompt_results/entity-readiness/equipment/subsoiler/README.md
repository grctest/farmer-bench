# Subsoiler — entity readiness audit

- **Entity:** `subsoiler` ("Subsoiler"), tillage T1, tractor-mounted, `till`, 150 hp, 3 m, published working speed 5 kph, 7-day lead.
- **Prompt:** `/workspace/farmer-bench/prompts/plan-prompt/equipment-19-subsoiler.md`
- **Evidence base:** direct source reads of the current tree (no `lat` CLI, no `bun test`, no model provider, no dispatcher probe). Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime probe was authorised; runtime behaviour is **not re-probed**.
- **Fixed-context record for any probe (not executed):** seed `farmbench`, ruleset `realism`, opening scenario `catalog starting_fleet`, horizon 365 days.

## Overall verdict: Partially functional

(original verdict -> enhanced verdict: Partially functional -> Partially
functional)

- **Technical support:** the deep-tillage loop is wired: catalog identity with a 7-day lead and delivery gate, acquisition/lease, tractor + implement binding with a 150 hp floor, validated deep-rip depth/spacing bounds (`INVALID_TILL_SETTINGS`), deep-compaction relief and rooting-depth gain feeding yield and NAV, draft fuel uplift, weather-aware wear and an implement-specific shank break curve, service/breakdown/repair, lay-up and condition-based resale/auction/NAV. Gaps are around discoverability, condition-blind deep relief, and the applicability of the cold-start stage.
- **Economic viability:** **not verified** (no fixed-seed run performed).

### Enhancement pass

Re-verified against current source: confirmed 3, corrected 1, invalidated 0,
new 1. SS-01/SS-02/SS-04 hold at their cited symbols; SS-03 is corrected -
a tankless subsoiler is NOT exempt from cold exposure because every acquired
machine is stamped `winterExposureEligible: true`, only diesel cold-start is
inapplicable; NEW-01 records that deep-rip relief ignores implement condition.
Runtime not re-probed (recorded context: seed `farmbench`, ruleset `realism`,
opening `catalog starting_fleet`, 365 days).

## Stage matrix

| Stage | Verdict | One-line reason |
|---|---|---|
| 01 Identity, catalog, acquisition | Functional | one row, 900,000/472,500/20,250, lead 7, delivery gate; duplicate buy refused (not in starting fleet) |
| 02 Work enabled, compatibility | Functional | till needs mounted implement; 150 hp enforced; 0.5 h attach |
| 03 Best/worst field conditions | Functional | mud/frozen multipliers; trafficability; compaction depth visible |
| 04 Settings, depth, calibration | Partial | deep seam live but only via separate deep args; calibration has no deep-specific kind |
| 05 Operation, capacity, fuel | Functional | 3 m/5 kph capacity; high-draft fuel uplift; tractor pays |
| 06 Wear, service, breakdown | Functional | wear, service, hazard, shank break curve live |
| 07 Repair and parts | Functional | downtime/parts/express/yard live |
| 08 Winter lay-up, cold start | Partial / N-A | lay-up live; tankless implement exempt from cold soak |
| 09 Crop-enterprise interaction | Functional | deep compaction/rooting feed yield; no-till refused |
| 10 Resale, auction, NAV | Functional | condition-priced resale, auction fees, NAV |
| 11 Failure modes, recovery | Partial | specific, non-destructive; no-till refusal omits enabling tool; deep args hidden |
| 12 Profit, invariants, repeatability | Not verifiable (economic) | wired; no runtime reconciliation |

## Top findings

1. **SS-01 (Medium)** a `till` order bound to the subsoiler only relieves deep compaction if the caller supplies the separate `deepDepth*`/`shankSpacing*` arguments; ordinary `depthCm`/`passes` produces only shallow `till_soil` settlement (`src/farmbench/tools/registry-work-orders.ts:794-860`; `src/farmbench/engine/crop-operations.ts:1795-1838`).
2. **SS-02 (Low)** there is no `subsoiler`-specific calibration kind; the only relevant seam is the shared `cultivator_depth` gauge (`src/farmbench/engine/calibration.ts:47-52`).
3. **SS-03 (Low, corrected)** diesel cold-start is not applicable to this tankless implement, but cold exposure IS: acquired machines carry `winterExposureEligible: true`, so the tankless exposure path runs on freezing nights (`src/farmbench/engine/machinery-system.ts:2555-2573`).
4. **SS-04 (Low)** `TILLAGE_SYSTEM_CONFLICT` does not name `set_tillage_system` as the enabling tool (`src/farmbench/tools/registry-work-orders.ts:531-540`).
5. **NEW-01 (Medium)** deep-rip relief is condition-blind: `deepRelief` has no implement-wear term, so a worn subsoiler relieves the same deep compaction as a fresh one (`src/farmbench/engine/crop-operations.ts:1795-1832`; contrast the shallow `conditionFactor` at `:1760-1785`).

## Files

`README.md`, `stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.
