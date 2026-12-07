# Gate 6 — Observable and actionable

Verdict: **Pass** (notices name cause and enabling tool); care-status readout unverified.

| Trace field | Value |
|---|---|
| Alerts | `speciesChoreAlerts` (species-husbandry.ts:657) lists due chores; `poultryAlerts` (poultry.ts:723) emits shell-quality (<80), light (<14h), molt, hatch-due, placement; `poultryNextActions` (:878) emits register/place/light/collect/sell with `enablingTool`. |
| Night notices | `FLOOR_EGG_DEGRADED` names `collect_eggs` (:917-921); `EGG_COLD_CHAIN` / `EGG_STALE` name the lot and the sale outlet (:1046-1058); `SPECIES_CHORE_MISSED` (:992-1002). |
| Deadline / severity | severity set per alert (`low`/`medium`/`high`); missed-chore notice includes overdue days. |
| `careStatus` | Cited to `src/farmbench/engine/care.ts#careStatus`, but `care.ts` is **unreadable** in this environment (filesystem I/O error) and the symbol was not found by grep. **Not verifiable** |
| Exact symbols | `poultryAlerts` (:723), `poultryNextActions` (:878), `advanceSpeciesChoresNight` (:928). |
| Evidence label | **source-verified** for notice codes; **not verified** for `careStatus`. |
