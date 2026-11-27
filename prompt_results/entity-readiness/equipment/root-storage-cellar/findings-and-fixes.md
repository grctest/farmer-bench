# Findings and fixes — ROOT-STORAGE-n / ROOT-STORE-n

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 0 · Medium 2 · Low 1.

Stale prior-audit claims re-derived as **not current**: absent root helpers claim (now `rootQuantityCwt`/`rootOccupancyCwt`/`storageOverflowBu` all have live callers at `storage.ts:166-167,349-354,372`).

---

## RC-01 (Medium) — `build_root_storage` is exposed in the `operations` domain, not `storage`

**Current:** `tools/registry/operations.ts:489` defines `build_root_storage` with `domain: 'operations'` and registers through `operationsToolEntries` (`registry.ts:171`). `storageToolEntries` (`storage.ts:1502`) exposes `store_root_crop` (`:1864`) and `configure_root_store` (`:2260`) but no build action; `nextRootStructureId` (`storage-logistics.ts:138-144`) produces `ROOT-STORAGE-n`.

**Required / fix:** Document the build tool as `operations#build_root_storage` (or re-export into storage with one canonical registration); keep the duplicate-ID guard.

- Positive regression: One provider-visible build tool creates `ROOT-STORAGE-1` once with a single cash/hours debit.
- Negative regression: No duplicate store can be minted by switching domains.

## RC-03 (Medium) — Root cure/hold timers are lot-level day arithmetic, not a timed structure action

**Current:** `configure_root_store` (`storage.ts:2260+`) validates temperature/RH against the grain-handling root profile and sets lot `storageQuality`; `potatoCureOutcome` (`crop-quality.ts:213-224`) and `rootHoldingWindowStatus` (`:353`) price storability 0.45–0.95 and 1–12% loss per 30 days (`:153-164`). No separate timed cure phase advances on the structure itself.

**Required / fix:** Publish cure/hold progress as an observable structure-level timer with its enabling tool, or document that cure is lot-day arithmetic in `crop-quality.ts`.

- Positive regression: A potato lot cured 12 days at 13–16 °C earns the published storability band and grade.
- Negative regression: An interrupted or out-of-band cure lowers storability and raises Night cwt loss.

## RC-02 (Low) — `repairStructureToolEntries` is a filter alias, not the live repair registration

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1628`) and `repair_structure` only mutates `state.structures` (`machinery-repair.ts:297-395`). Repair of root-cellar structures is the same `repair_structure` entry reached through the registered set; the slice is documentation-only.

**Required / fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map and state that the structure slice is not a separate registration.

- Positive regression: A spec link resolves to one provider-visible repair tool that restores a failed cellar.
- Negative regression: No agent expects the slice to be a second registered tool or double-charges a repair.
