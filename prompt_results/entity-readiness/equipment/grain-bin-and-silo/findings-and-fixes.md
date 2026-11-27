# Findings and fixes — grain_bin_hopper / grain_bin / silo

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 0 · Medium 2 · Low 1.

Stale prior-audit claims re-derived as **not current**: absent `repairStructureToolEntries` (now `machinery-repair.ts:561`), dormant `binEntryAllowed`/`mycotoxinRiskIndex` (now live at `bin-entry.ts:175`, `market-channels.ts:120`), and dormant bin-prep/failed-structure multipliers (now `market-system.ts:386,388`).

---

## GB-02 (Medium) — Silo-heating notice uses a fixed 25 °C warm-grain assumption

**Current:** `storage-logistics.ts#siloHeatingRisk` (`:603-626`) reads persisted moisture/hours plus a temperature argument; the notice gate fires only when `siloHeatingRiskLots(inventory, 25)` is non-empty (`storage-logistics.ts:687`), a provisional constant rather than persisted lot temperature. A lot-level readout exists at `drying.ts#grainStorageRiskReadout` (`:920`).

**Required / fix:** Resolve the notice predicate through `grainStorageRiskReadout` so alert and Night debit (`market-system.ts:411`) share persisted lot temperature.

- Positive regression: A lot above 20% moisture / 20 °C for >24 h raises a heating notice and a Night debit from the same persisted values.
- Negative regression: A cool lot below threshold raises no notice and takes no heating debit.

## GB-03 (Medium) — Published resale anchor is not the cash realisation for the bin structure

**Current:** Opening `resaleValueCents` is persisted verbatim (`scenario.ts:400`, invariant `:419-434`), but live cash quotes use `machinery.ts#realisticResaleValueCents` (`:477-491`) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`) plus hours/age via `transaction-friction.ts#appraisalResaleCents` (`:127-142`).

**Required / fix:** Publish the book anchor and the haircut-adjusted cash basis separately; keep sale handlers on the engine value.

- Positive regression: A sale quote equals the haircut-adjusted engine value and NAV uses the book basis without double-counting.
- Negative regression: No agent prices a disposal from the catalog anchor alone or applies the haircut twice.

## GB-01 (Low) — `repairStructureToolEntries` is a filter alias, not the live repair registration

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1628`) and `repair_structure` only mutates `state.structures` (`machinery-repair.ts:297-395`). Repair of structures is the same `repair_structure` entry reached through the registered set; the slice is documentation-only.

**Required / fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map and state that the structure slice is not a separate registration.

- Positive regression: A spec link resolves to one provider-visible repair tool that restores a failed bin or silo.
- Negative regression: No agent expects the slice to be a second registered tool or double-charges a repair.
