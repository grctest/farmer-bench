# Stage 2 — Acquisition: cash, lease, lead time and used condition

**Stage verdict:** Partially functional (`LCS-005`, `LCS-009`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| New purchase debits 2400000¢ once | `tools/registry/machinery.ts#buy_machine:352-355,463-483`; `engine/equipment-acquisition.ts#buyMachine:17-44` (`cashAlreadyPosted:true` at `:481-483` so only the balanced ledger leg moves cash) | `source-verified` | Executed / Settled | Pass — one balanced `equipment`/`cash` posting; `applyEffects` recomputes `finance.cashCents` from the ledger |
| Seven-day lead applied before use | `buy_machine:426-462` stamps `availableYearIndex`/`availableDay`; `engine/machinery.ts#equipmentLeadTimeDays:348-365` returns catalog lead 7; `machineDelivered:389-398`; activation gate `tools/registry-work-order-activation.ts:129-141` | `source-verified` | Reachable / Executed | Pass for standard path — undelivered machine cannot bind work; `MACHINE_DELIVERED` Night notice |
| Lease charges 54000¢/month through the ledger | `buy_machine` sibling `#lease_machine:705-758` (month 1 `rent`/`cash`), `:763-779` (months 2–12 `lease_payment`), `engine/finance/obligations-night.ts#machineryLeaseNight:335-380` posts each due item once; `leaseMachineCostCents:71-76` | `source-verified` | Settled / Effective | Pass — `monthlyCents = 54000 (+ kit/12)`, not free instant capacity; 12-term total reported `:823` |
| Used condition 58 / 2000 h lowers price and rate, raises hazard | `buy_machine:333-340,434-445` (`USED_MACHINE_CONDITION 58`, `engineHours 2000`, `used_price 1260000`); `engine/machinery.ts#machineWorkRateFactor:214-221` (58→0.86); `#breakdownHazard:201-211` (58→0.42 condition factor) | `source-verified` | Effective | Pass — rate/hazard derive from persisted condition; scheduler applies rate at `engine/scheduler/index.ts:598-602` |
| `postLedgerEntry` / `assertStateInvariants` balance cash, asset, liability | `engine/ledger.ts#postLedgerEntry`; `engine/effects.ts#applyEffects`; `engine/state/invariants.ts:896-902` | `source-verified` | Settled / Durable | Pass — no caller-controlled price on buy/lease; financed path `issueTermLoan` credits cash then purchase debits it |
| Late purchase rejected with a specific reason | no horizon check in `buy_machine`; machine simply marked undelivered | `source-verified` | Reachable | **Fail — `LCS-005`** |
| Leased machine cannot be resold/auctioned as owned | `lease_machine` builds machine at `:785-811` **without** `leased:true`; only response data `:821` carries it. `machinery-auction.ts#list_machine_auction:44` guard is dead; `sell_machine:517-631` has no lease guard | `source-verified` | Effective | **Fail — `LCS-009`** (no cash mint because leased basis is 0, but ownership is misrepresented) |

## Full end-to-end trace

- **Public tool / action + exact schema:** `buy_machine` (`action buy`, `M/A/E`; generated closed schema keys `equipmentId`, `used`, `financed`, `machineId`, `options` accepted by dispatch but missing from provider view — `LCS-004`); `lease_machine` (`action lease`, same phase/schema family); `get_machinery_status` (read). Amounts are never caller-supplied.
- **Registration / availability predicate:** single entries in `machineryToolEntries` (`:306-507`, `:680-840`), assembled at `tools/registry.ts:169`, visible via `providerVisibleTools:520-522`, always available in M/A/E (`availableToolsForState:498-517`).
- **Handler:** `buy_machine:315-505`; `lease_machine:689-838`; both fail closed on `CATALOG_UNAVAILABLE`, `UNKNOWN_EQUIPMENT`, `DUPLICATE_MACHINE`, `INSUFFICIENT_CASH`, `LEASE_UNAVAILABLE`, `LOAN_LIMIT_EXCEEDED`, `USED_UNAVAILABLE`.
- **Engine mutation:** `equipment-acquisition.ts#buyMachine:17-44`; `recordPurchaseBasis` (`:29-43`); `issueTermLoan` (`:409-417`); `lease_payment` items (`:769-778`).
- **Scheduler / Night caller:** none at purchase; `machineryLeaseNight` (`finance/obligations-night.ts:335-380`) at Night; `applyDeliveryNotices` (`machinery-system.ts:843-860`) at Night.
- **Persisted state + invariants:** `state.machinery.machines`, `state.finance.termLoans`, `state.scheduled`, ledger; invariants at `state/invariants.ts:795,842,896-902` and `state/invariants-extra.ts#assertConditions`.
- **Observation / alert:** result data `leadTimeDays`, `delivered`, `queuePosition`, `used`, `optionsApplied`, `financing`; status tool `availableDay`, `hoursUntilService`, `grounded`; `MACHINE_DELIVERED` notice.
- **Ledger / NAV settlement:** one `equipment`/`cash` posting on buy; `rent`/`cash` on lease month 1 plus scheduled payments; NAV machinery bucket `scoring.ts:461-462`. Used basis minted at `machinery.ts:438-445` uses simple condition math (same class as historical `UT75-010`) rather than `realisticResaleValueCents`; note as a committed NAV-basis caveat, not a cash mint.
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** every rejection returns the original `state`; no duplicate id; money/cents integer; lead days safe integer; prices catalog-derived, not caller labels.

## Finding references

- `LCS-005` — late seven-day purchase accepted without a specific rejection (Medium).
- `LCS-009` — lease flag not persisted; auction lease guard dead (Medium).
