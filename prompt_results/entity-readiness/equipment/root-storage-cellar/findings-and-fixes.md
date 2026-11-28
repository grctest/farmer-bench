# Findings and fixes — `ROOT-STORAGE-n` / `ROOT-STORE-n`

Ranking: **Critical** = core-loop blocker / corruption / crash / mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 3 · Low 1.

## Resolved since the stale audit (do not re-report as open)
- The stale "absent root helpers" claim is resolved: `rootQuantityCwt` (`storage-logistics.ts:79`), `rootOccupancyCwt` (`:190`), `storageOverflowBu` (`:546`) all have live callers in `registry/storage.ts:166-167,349-354,372,2010-2092` and `observe-views.ts:395,400`.

---

## RC-01 (Medium) — `build_root_storage` is exposed in the `operations` domain, not `storage`
**Current:** `tools/registry/operations.ts:489` defines `build_root_storage` (`domain: 'operations'`) and registers via `operationsToolEntries` (`registry.ts:171`). `storageToolEntries` (`registry/storage.ts:1502`) exposes `store_root_crop` (`:1864`) and `configure_root_store` (`:2260`) but no build action. `nextRootStructureId` (`storage-logistics.ts:138-144`) produces `ROOT-STORAGE-n`.
**Fix:** document the build tool as `operations#build_root_storage` (or re-export into storage with one canonical registration); keep the duplicate-ID guard.
- Positive regression: one provider-visible build tool creates `ROOT-STORAGE-1` once with a single cash/hours debit.
- Negative regression: no duplicate store can be minted by switching domains.

## RC-03 (Medium) — Cure/hold timers are lot-level day arithmetic, not a timed structure action
**Current:** `configure_root_store` (`registry/storage.ts:2260+`) validates temperature/RH against the grain-handling root profile and sets lot `storageQuality`; `potatoCureOutcome` (`crop-quality.ts:213-224`) and `rootHoldingWindowStatus` (`:353`) price storability 0.45–0.95 and 1–12% loss per 30 days (`:153-164`). No separate timed cure phase advances on the structure itself.
**Fix:** publish cure/hold progress as an observable structure-level timer with its enabling tool, or document that cure is lot-day arithmetic in `crop-quality.ts`.
- Positive regression: a potato lot cured 12 days at 13–16 °C earns the published storability band and grade.
- Negative regression: an interrupted/out-of-band cure lowers storability and raises Night cwt loss.

## RC-04 (Medium, newly derived) — Failed-structure spoilage step does not cover root stores
**Current:** `infrastructure-assets.ts#failedStorageSpoilageFactor:700-718` applies `FAILED_BIN_SPOILAGE_STEP=0.25` (`:691`) only when the asset `kind` is `grain_bin` or `silo`. A failed root cellar has no path through this helper; its lots decay only via the generic crop-quality path (`crop-quality.ts:1005`).
**Fix:** extend `failedStorageSpoilageFactor` to recognise the root-store kind and apply the step to root lots at Night (mirror `market-system.ts:388`).
- Positive regression: a failed cellar raises spoilage on every stored root lot, not just grain bins.
- Negative regression: a sound cellar keeps the baseline decay rate.

## RC-02 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- Positive regression: one provider-visible repair tool restores a failed cellar.
- Negative regression: no agent expects a second registered repair tool or double-charges a repair.
