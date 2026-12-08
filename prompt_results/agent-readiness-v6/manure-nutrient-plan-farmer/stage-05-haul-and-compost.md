# Stage 5: Haul and compost

Whether surplus can be hauled/sold at freight-derived economics, and feedstock can be composted, cured and returned to fields.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_manure` actions `haul|sell|pile|turn|apply` (`tools/registry/manure-storage.ts:174-278`). |
| Reachable | Verified | Requires a registered facility with level ≥ kg and herd pool ≥ kg (`engine/manure-storage.ts:742-777`); ≤ 24 hauls/year; compost ≤ 12 windrows; owner-hours gate for pile/turn (`:37-59`). |
| Executed | Verified (symbol) | `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`. |
| Effective | Partial | Haul prices freight and mints a settled zero-book lot; compost cures after 3 turns + 60 days. Compost nutrient return is double-credited (MNP-04), its winter gate uses a narrower AU authority (MNP-02), and its setback path omits mitigation inputs and the unknown-distance penalty while passing the water class (MNP-03, corrected). |
| Observable | Verified | `status` exposes windrows, turn-due, hauls this year and the haul cap. |
| Settled | Verified | Haul posts freight to `storage` and revenue to `other_income` through `pay` (`:806-813`); the lot is retired without a second credit (`tools/registry/manure.ts#sellBulkLot`). |
| Repeatable | Verified | Turn interval ≥ 7 days (`:941-945`); cured windrow apply removes it. |

## Trace

- Public tool/action: `manage_manure action=haul|sell|pile|turn|apply`.
- Registration/availability: field_work domain, `M/A/E`.
- Handler: `manureStorageToolEntries`.
- Engine mutation: facility level, mass ledger, hauls, windrows, field soil.
- Scheduler/Night caller: `advanceManureStorageNight` cures windrows and books cure labour (`:625-676`).
- Persisted state/invariants: `ManureStorageState`, `CompostWindrowRecord`, `ManureHaulRecord`; `assertManureStorageState`.
- Observation/alert: `manure:cured:*`, `manure:turn_due:*`.
- Ledger/NAV: haul freight/revenue; compost amendment cost; cure labour to `labor`.
- Source symbol: `src/farmbench/engine/manure-storage.ts#haulManure` / `#applyFinishedCompost`.
- Evidence class: source-verified.

## Verdict

Partially functional. Haul, compost and cure are live; finished-compost return double-counts nutrients, uses a narrower winter AU authority, and omits mitigation/unknown-distance handling in its setback path.
