# Gate 9 — Settled and durable

**Gate verdict: Partial.** Every priced step posts through the ledger and survives snapshots, but one forage step (raking) has no once-key, the zoned stand deletion is silent, and the perennial NAV bucket disappears without a notice.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `plant_field`, `manage_forage`, `sell_forage`, `harvest_field`, `terminate_work_order`, `pay_estimated_tax`/`file_tax_return` (indirect) |
| Registration/availability predicate | M/A/E phase gates |
| Handler | Planting/harvest completion hooks; `forageToolEntries`; `marketsToolEntries` |
| Engine mutation | Ledger postings, inventory changes, `finance.cashCents` recomputed via `accountBalanceCents` |
| Scheduler/Night caller | `runScheduler` posts seed/fuel/wear; `advanceForageNight` posts combustion losses; `createFinanceSystem` night sequence |
| Persisted state | Ledger postings, inventory, forage seam, stand |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, NAV breakdown |
| Recovery action | see gate 7 |
| Buyer/disposal gate | see gate 8 |
| Ledger/NAV settlement | seed expense; bale storage `storage`/`cash`; lab `crop_protection`/`cash`; combustion `losses`/`inventory`; sale `cash`/`crop_sales` |
| Exact source symbols | `src/farmbench/engine/forage.ts#pay`, `#baleForage`, `#advanceForageNight`, `#testForageLot`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scheduler` seed posting; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts#assertForageState` |
| Evidence class | source-verified |

## Posting inventory

| Event | Accounts | Once-key / idempotency |
|---|---|---|
| Seed purchase | seed expense debit / cash credit | Work order binds once; persisted seed data on the order |
| Mowing, raking, baling fuel/wear | fuel/repairs debit / cash credit | Per completed order |
| Bale storage cost | storage debit / cash credit | Per bale completion |
| Lab test | crop_protection debit / cash credit | Per test record; capped 24 pending |
| Combustion loss | losses debit / inventory credit | One notice id per year/day/lot; lot quantity decremented |
| Forage sale | cash debit / crop_sales credit | Lot quantity decremented; depleted flag |
| Perennial stand NAV | `perennialStands` bucket | Recomputed each NAV read; drops at 4-year expiry |

## Durability and replay checks

| Check | Result |
|---|---|
| Duplicate mow completion | Safe: second completion finds `lastForageCutYearIndex`/existing record and returns `NO_FORAGE_STAND` without mutation (`forageCutBlockReason`) |
| Duplicate bale completion | Safe: the windrow is `baled`, so `baleForage` finds no active windrow and returns unchanged state (`index < 0`) |
| Duplicate rake completion | **Unsafe in principle**: each rake completion adds +2 `qualityPct` with no once-key (`forage.ts:1340-1351`); protection depends entirely on the scheduler transitioning the order once |
| Duplicate harvest completion | Whole-field: order-id lot id and scheduler terminal transition; zoned lot id `L-<field>-<zone>-<crop>-Y<year>` has no cut suffix for non-flowers, so a hypothetical second cut would collide (unreachable today because the stand is removed) |
| Snapshot/replay | Ledger rows are content-addressed and verified on read (`persistence.md`); forage state is validated by `assertForageState` |
| Year rollover | Stand, hay lots, history and ledger rows persist; no day-365 clear of forage state exists in source |

## Notes

- Combustion loss is posted only when `burnedKg > 0` and `lossCents > 0`, so a quiet night writes nothing.
- The `storageQuality.nightlySpoilageOwned` flag prevents the generic storage-ageing pass from double-decrementing hay quantity (the forage Night pass owns it); it still updates `storageLossPct` and the grade.
