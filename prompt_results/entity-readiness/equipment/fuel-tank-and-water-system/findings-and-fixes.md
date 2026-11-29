# Findings and fixes — `fuel_tank` / `water_system` (current-source re-run, 2026-11-28)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All statuses re-derived from current `src/` (no runtime probe). Open counts: Critical 0 · High 0 · Medium 3 · Low 1.

## Resolved before this re-run (do not re-report as open)
- `scheduleFuelDelivery` exists — `tools/registry/machinery-logistics.ts:888` with callers `:762,1019`; dated next-morning fill via `nextMorning:833`. The stale "symbol absent" claim is false.
- `dieselQuoteCentsPerL` live — `engine/machinery.ts:1152` with callers (`observe.ts:229`). The stale "absent" claim is false.
- `FUEL_TANK_RESERVE_L = 5` at `machinery.ts:1121` with scheduler gating (`machine-capability.ts:254,263,278`). The stale "absent" claim is false.

---

## FW-02 (Medium) — Water status live in livestock paths but not a dedicated farmstead-water seam
- **Current:** `water-operations.ts#waterSystemStatus:201` has live callers at `livestock-tick.ts:373` and `registry/livestock.ts`; `registry/water.ts` exposes `get_water_status` and `registry/water-operations.ts:33` exposes `manage_water_ops`, whose `trough` action (`:83-93`) calls `checkStockWater` (`water-operations.ts:432`) which uses `waterFreezeFraction` directly rather than the full `waterSystemStatus` supply/failure value. **source-verified.**
- **Fix (exact symbols):** Have `registry/water-operations.ts#manage_water_ops` expose a `status` action returning `waterSystemStatus`, or document `get_water_status` as the provider-visible readout of that seam so freeze/supply/failed-pump state is observable before winter.
- **Positive regression:** `manage_water_ops action=status` returns the same freeze fraction and supply that drives livestock refusal.
- **Negative regression:** No agent reads a water label that disagrees with the livestock tick.

## FW-03 (Medium) — Freeze-refusal authority lives in `livestock-reserves.ts`, not `water-operations.ts`
- **Current:** `waterFreezeFraction` is defined at `engine/livestock-reserves.ts:100` and consumed by `grazing.ts:382,408,471`, `livestock-husbandry.ts:493`, `livestock-tick.ts:287`, `livestock-tick-helpers.ts:212` and `water-operations.ts:11,217`. The prompt cites it as a water-operations helper. **source-verified.**
- **Fix (exact symbols):** Document `livestock-reserves.ts#waterFreezeFraction` as the authority and keep `water-operations.ts` a caller; do not duplicate the curve.
- **Positive regression:** Heated troughs reduce the persisted freeze fraction and livestock do not refuse water.
- **Negative regression:** Unheated troughs in a freeze raise the fraction and a specific refusal code.

## FW-05 (Medium) — Published resale anchor is not the cash realisation
- **Current:** 300000¢ / 500000¢ are persisted book anchors (`scenario.ts:111,119`); live quotes use `machinery.ts#realisticResaleValueCents:477` with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`) and hours/age via `transaction-friction.ts#appraisalResaleCents`. **source-verified.**
- **Fix (exact symbols):** Publish book and cash bases separately in `buildObservation`/`get_machinery_status`; keep sale handlers on the engine value.
- **Positive regression:** A sale quote equals the haircut-adjusted engine value and NAV uses book once.
- **Negative regression:** No anchor-only pricing or double haircut.

## FW-04 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration
- **Current:** `machinery-repair.ts#repairStructureToolEntries:572` is `repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`registry/machinery.ts:1547`). The structure branch mutates `state.structures`. **source-verified.**
- **Fix (exact symbols):** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- **Positive regression:** One provider-visible repair tool restores the tank/water system.
- **Negative regression:** No agent expects a second registered repair tool or double-charges a repair.

## Verified present (no finding)
Identity/capacity/condition (`scenario.ts:111,119`, `storage-state.ts#StructureState`), quote tiers (`fuel-pricing.ts`), dated delivery and reserve (`machinery-logistics.ts:888`, `machinery.ts:1121`), burn from tank (`machinery.ts#machineFuelBurnL:1280`), storm/flood (`infrastructure-assets.ts#applyStructureWeatherDamage:1001`, `#protectAssetsFromFlood:1320`), resale/auction (`machinery.ts:400,1560`), ledger/NAV/invariants/observation — all **source-verified**.
