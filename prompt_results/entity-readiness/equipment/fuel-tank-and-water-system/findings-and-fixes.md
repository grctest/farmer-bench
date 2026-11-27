# Findings and fixes — fuel_tank / water_system

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 0 · Medium 3 · Low 2.

Stale prior-audit claims re-derived as **not current**: absent `dieselQuoteCentsPerL` claim (now `machinery.ts:1152` with three live callers); absent 5 L reserve claim (`FUEL_TANK_RESERVE_L=5` at `machinery.ts:1121` with scheduler gating).

---

## FW-02 (Medium) — Water status is live in livestock paths but not a dedicated farmstead-water action

**Current:** `waterSystemStatus` (`water-operations.ts:201`) has live callers at `livestock-tick.ts:373` and `tools/livestock/registry-livestock.ts:1668`; `water.ts` exposes `get_water_status` (`:103`) and `water-operations.ts` exposes `manage_water_ops` (`:33`), but neither is the `waterSystemStatus` seam itself.

**Required / fix:** Wire `waterSystemStatus` into `manage_water_ops` (or document `get_water_status` as the provider-visible readout) so freeze/supply state is observable before winter.

- Positive regression: `manage_water_ops` returns the same freeze fraction and supply that drives livestock refusal.
- Negative regression: No agent reads a water label that disagrees with the livestock tick.

## FW-03 (Medium) — Freeze refusal authority lives in `livestock-reserves.ts`, not `water-operations.ts`

**Current:** `waterFreezeFraction` is defined at `livestock-reserves.ts:100` and consumed by `grazing.ts:382,408,471`, `livestock-husbandry.ts:493`, `livestock-tick.ts:287` and `water-operations.ts:217`. The prompt cites it as a water-operations helper; the authority is livestock-owned.

**Required / fix:** Document `livestock-reserves.ts#waterFreezeFraction` as the authority and keep `water-operations.ts` a caller; do not duplicate the curve.

- Positive regression: Heated troughs reduce the persisted freeze fraction and livestock do not refuse water.
- Negative regression: Unheated troughs in a freeze raise the fraction and a specific refusal code.

## FW-05 (Medium) — Published resale anchor is not the cash realisation for the tank/water system

**Current:** Opening `resaleValueCents` is persisted verbatim (`scenario.ts:400`, invariant `:419-434`), but live cash quotes use `machinery.ts#realisticResaleValueCents` (`:477-491`) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`) plus hours/age via `transaction-friction.ts#appraisalResaleCents` (`:127-142`).

**Required / fix:** Publish book and cash bases separately; keep sale handlers on the engine value.

- Positive regression: A sale quote equals the haircut-adjusted engine value and NAV uses the book basis without a double haircut.
- Negative regression: No agent prices a disposal from the catalog anchor alone or applies the haircut twice.

## FW-01 (Low) — `scheduleFuelDelivery` is not a standalone symbol; delivery is inline in `refuel`

**Current:** No `scheduleFuelDelivery` symbol exists in current `src/`. Next-morning delivery is computed in `machinery-logistics.ts#refuel` via `nextMorning` (`:833,905,980`), with the 5 L reserve at `machinery.ts:1121` and quote at `machinery.ts#dieselQuoteCentsPerL` (`:1152`).

**Required / fix:** Update the tool map to cite `machinery-logistics.ts#refuel` and its inline `nextMorning` path as the delivery tool.

- Positive regression: A short yard tank schedules a dated next-morning fill that cannot be double-claimed.
- Negative regression: No agent calls a non-existent `scheduleFuelDelivery` tool.

## FW-04 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`machinery.ts:1628`) and the structure branch mutates `state.structures` (`machinery-repair.ts:297-395`). Repair of the utility asset reaches the registered `repair_structure` entry.

**Required / fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; state that the slice is documentation-only.

- Positive regression: One provider-visible repair tool restores the utility asset, posting cash once.
- Negative regression: No agent expects the slice to be a second registered tool or double-charges a repair.
