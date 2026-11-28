# Findings and fixes — `fuel_tank` / `water_system`

Ranking: **Critical** = core-loop blocker / corruption / crash / mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 3 · Low 1.

## Resolved since the stale audit (do not re-report as open)
- **`scheduleFuelDelivery` now EXISTS** — `tools/registry/machinery-logistics.ts:888` with callers at `:762` and `:1019`; it schedules a dated next-morning fill via `nextMorning:833,905,980`. The stale FW-01 claim "no `scheduleFuelDelivery` symbol exists" is **false against current source** and is removed.
- `dieselQuoteCentsPerL` is live at `machinery.ts:1152` with callers; `FUEL_TANK_RESERVE_L = 5` at `machinery.ts:1121` with scheduler gating. Both stale "absent" claims resolved.

---

## FW-02 (Medium) — Water status is live in livestock paths but not a dedicated farmstead-water action
**Current:** `waterSystemStatus` (`water-operations.ts:201`) has live callers at `livestock-tick.ts:373` and `tools/livestock/registry-livestock.ts:1668`; `water.ts` exposes `get_water_status` (`:103`) and `water-operations.ts` exposes `manage_water_ops` (`:33`), but neither is the `waterSystemStatus` seam itself.
**Fix:** wire `waterSystemStatus` into `manage_water_ops` (or document `get_water_status` as the provider-visible readout) so freeze/supply state is observable before winter.
- Positive regression: `manage_water_ops` returns the same freeze fraction and supply that drives livestock refusal.
- Negative regression: no agent reads a water label that disagrees with the livestock tick.

## FW-03 (Medium) — Freeze-refusal authority lives in `livestock-reserves.ts`, not `water-operations.ts`
**Current:** `waterFreezeFraction` is defined at `engine/livestock-reserves.ts:100` and consumed by `grazing.ts:382,408,471`, `livestock-husbandry.ts:493`, `livestock-tick.ts:287` and `water-operations.ts:217`. The prompt cites it as a water-operations helper.
**Fix:** document `livestock-reserves.ts#waterFreezeFraction` as the authority and keep `water-operations.ts` a caller; do not duplicate the curve.
- Positive regression: heated troughs reduce the persisted freeze fraction and livestock do not refuse water.
- Negative regression: unheated troughs in a freeze raise the fraction and a specific refusal code.

## FW-05 (Medium) — Published resale anchor is not the cash realisation
**Current:** 300000¢ / 500000¢ are persisted book anchors; live quotes use `machinery.ts#realisticResaleValueCents:477-491` with `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (`:1503`) and hours/age via `transaction-friction.ts#appraisalResaleCents`.
**Fix:** publish book and cash bases separately; keep sale handlers on the engine value.
- Positive regression: a sale quote equals the haircut-adjusted engine value and NAV uses book once.
- Negative regression: no anchor-only pricing or double haircut.

## FW-04 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- Positive regression: one provider-visible repair tool restores the tank/water system.
- Negative regression: no agent expects a second registered repair tool or double-charges a repair.
