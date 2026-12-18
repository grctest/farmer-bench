# Stage 8 — Failure modes and recovery

**Verdict: Mostly functional** — every rejection is specific and state-preserving; two settlement paths fail the "post once / no forged economics" expectation (F-WD-01, F-WD-03), and one requested guard is unmodeled (F-WD-06).

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Failure-mode matrix

| Failure mode | Rejection / consequence | Source symbol / line | Non-destructive? | Recoverable? |
|---|---|---|---|---|
| Storage overflow | `MANURE_OVERFLOW` fine per mark, no full-block; mark clears when freeboard restored | `manure-storage.ts:590-623` | yes | yes |
| Missed collection | `COLLECTION_MISSED` notice, `enablingTool: 'collect_waste'`, once per due ordinal | `waste-system.ts:504-540` | yes | yes (`collect_waste`) |
| Expired dead-stock deadline | `dead_stock` duty charged if deaths exceed `dispose` tasks past 24–72 h | `waste-system.ts:688-707`; `livestock-husbandry.ts:1488-1492,1568-1573` | yes | yes (`manage_livestock` dispose) |
| Setback breach | efficacy 0.5 + `manure_runoff` violation, application still allowed | `manure.ts:577-598`, `manure-storage.ts:1054-1071` | yes | yes (future care) |
| Winter ban | efficacy 0.5 + `manure_window` violation; caller variance ignored | `manure.ts:466-515`, `manure-storage.ts:1072-1097` | yes | yes (state-issued variance) |
| Insufficient spreader capacity | **not modeled** | `manure.ts:819` (`not_modeled`) | n/a | **F-WD-06** |
| Caller-forged nutrient value | ignored/echoed; nutrients from engine profile + state | `manure.ts:325-338,459-483,557-576`; `manure-application.ts#calculateManureNutrients :456` | yes | yes |
| Insufficient inventory / acres / funds | `INSUFFICIENT_INVENTORY`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS` | `manure.ts:255-277,711-718`; `manure-storage.ts:764-786,368-370` | yes | yes |
| Rider over-purchase | `ALREADY_ACTIVE` with no second premium | `tools/registry/manure.ts:871-877` | yes | yes |
| Duplicate collection | re-charges 4,000c | `operations.ts:258-263` | **no (F-WD-03)** | partially |
| Duplicate spill liability | two full posts on the same night | `automation.ts:503-521` + `waste-system.ts:547-617` | **no (F-WD-01)** | partially |

## Complete trace

- **Public tool / schema:** `manage_manure` closed schema (action alternatives), `apply_manure` generated schema with typed optional booleans, `collect_waste`/`contain_spill`/`record_spill` generated schemas, `activate_pollution_rider` schema with `capCents`/`riderCapCents`.
- **Registration / availability:** all registered once in `TOOL_REGISTRY` (`tools/registry.ts:74-166`); no placeholder/shadow entries for these names.
- **Handler → engine mutation:** rejected calls return the original `state` object; successful calls mutate through `chargeWasteDuty`, `pay`, `postLedgerEntry`, `applyNutrients`, `activatePollutionRider` and `withStorage`.
- **Scheduler / Night caller:** recovery notices and fines are posted only at Night via `advanceWasteNightTick` / `advanceWasteInspectionNight`; the duplicated post is F-WD-01.
- **Persisted state / invariants:** `assertWasteState` (`invariants-waste.ts:7-55`), `assertManureApplicationRecords`/`assertManureStorageMassConservation` (`manure-invariants.ts:27-125,322-375`), `assertManureStorageState` (`invariants-extra.ts:1376-1424`), `pollutionRider` check (`:2767-2776`).
- **Observation / alert:** each rejection code is registered in `tools/tool-codes.ts#TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES`; notices name the enabling tool (`noticeEnablingTool`, `observe-alerts.ts:4516-4519`).
- **Ledger / NAV settlement:** no cash is minted by a rejected or forged call; the only penny leaks are the two documented double-charge defects.

## Notes

- Only `dry_run` domains are machinery/labor/markets/finance/leases/field_work/livestock/apiary/storage/operations/scheduler (`tool-domains.md`), and `operations` is among them — so `collect_waste` can be previewed, but the preview uses the same non-idempotent handler and will show a charge that a commit would repeat.
- Caller-supplied `animalUnitCapacity`, `snowCoverCm`, `groundFrozen`, `emergencyDnrVariance`, `waterClass`, `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` are validated for type but ignored for settlement and echoed in `ignoredArgs` where not state-stamped (`manure.ts:325-338,453-460,478-482,540-555`).

## Regression scenarios

- Positive: after an overflow fine, emptying a facility below `capacity × 0.9` clears `manureOverflowMarks` and no further fine posts; after a missed collection, `collect_waste` clears the due flag and no new `COLLECTION_MISSED` notice appears for the same due ordinal.
- Negative: a caller passing forged `nutrients: { nitrogenKgHa: 9999 }` or `animalUnitCapacity: 0` to `apply_manure` changes no soil value and no winter branch, with the key echoed in `ignoredArgs`; two `collect_waste` calls in one day must post only one charge after the F-WD-03 fix.
