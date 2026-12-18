# Stage 2: Acquisition — cash, lease and used condition

**Stage verdict: Partially functional.** Evidence class **source-verified**; no runtime probe. All acquisition mechanics are wired; the used-unit NAV basis is the open economic seam (ST-USED-NAV).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine`, `lease_machine`, `sell_machine` registered once in `machineryToolEntries` |
| Reachable | PASS | phase `M/A/E`, machinery domain active; cash/lead/tier gates are state-derived |
| Executed | PASS | handlers debit ledger once and call `buyMachine`/`sellMachine` with `cashAlreadyPosted` |
| Effective | PASS | machine minted with unique id, condition/hours/resale from catalog truth; lease mints `leased: true` and zero resale |
| Observable and recoverable | PASS | `INSUFFICIENT_CASH` names `borrow_operating_line`, `TIER_NOT_QUALIFIED` names certification, duplicate codes name `sell_machine` |
| Settled and durable | PASS | balanced `post`/`applyEffects` entries, purchase-basis record, invariants on post-invoke state |
| Repeatable and economical | PARTIAL | second purchase refused; **ST-USED-NAV** instant NAV drop; no fixed-seed season run |

## Complete trace

- **Public tools/schema:** `buy_machine` (line 831, fields `equipmentId`, `used`, `machineId`, `recommendationId`, `financed`, `options` admitted via `DEALER_HANDLER_ARG_KEYS`); `lease_machine` (line 1681); `sell_machine` (line 1460); `cancel_machine_order` (line 1317). All in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.
- **Registration/availability:** phase `M/A/E`; no `available`/`prerequisite` predicate on these entries; domain machinery present in opening fleet. T1 requires no certification (`machineTierAllowedFor`, `equipment-acquisition.ts` lines 33–45).
- **Handler:**
  - Buy resolves catalog row (lines 839–852), enforces tier, refuses used-without-price (`USED_UNAVAILABLE`), parses options, computes `costCents = used ? used_price : purchase_price` (lines 890–892), `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (line 893). Caller `machineId` is echoed in `ignoredArgs`; id comes from `nextMachineId(state)` (lines 905–915). Duplicates refused (`DUPLICATE_MACHINE` line 961, `DUPLICATE_EQUIPMENT` line 966). Lead beyond year refused (`LEAD_TIME_EXCEEDS_HORIZON`, lines 972–985). `recommendationId` must match a persisted, unexpired advice (lines 999–1045). Owner hours 0.25 h (line 1046, `EQUIPMENT_ACQUISITION_OWNER_HOURS.buy`).
  - Mint: `condition = used ? 58 : 100`, `engineHours = used ? 2000 : 0`, `lastServiceEngineHours = 2000 : 0`, `fullConditionValueCents = used ? purchase_price_cents : costCents`, `resaleValueCents = used ? realisticResaleValueCents(...) : costCents` (lines 1165–1196). `USED_MACHINE_CONDITION = 58` (`machinery.ts` line 654).
  - Posting: one balanced `post` — equipment debit / cash credit for `costCents` (lines 1250–1267) — then `buyMachine(posted, machine, costCents, { cashAlreadyPosted: true })` (line 1268), which appends the asset and records purchase basis (`equipment-acquisition.ts#buyMachine` lines 48–75).
  - Lease: `monthlyCents = leaseMachineCostCents(base 33750 + option share, 1) = 33750` (lines 1742–1745; helper `equipment-acquisition.ts` lines 102–107); 11 further payments scheduled; lead time from catalog (0 days for this picker, lines 1766–1779); leased asset carries no equity (`realisticResaleValueCents` returns 0 when `leased === true`, `machinery.ts` line 585), cannot be sold/auctioned, and is repossessed at expiry (`machinery-system.ts#repossessExpiredLeases` lines 1618–1656).
- **Scheduler/Night caller:** no acquisition system; lease payments and repossession run in `createMachinerySystem`'s Night pass (line 679).
- **Persisted state/invariants:** `state.machinery.machines`, `state.finance.cashCents`, `state.ledger`, purchase basis, issued-id set; `assertStateInvariants` on post-invoke state (`dispatcher.ts` line 1620).
- **Observation/alert:** `get_machinery_status` shows condition, hours, resale, leased/expiry, `hoursUntilService`, `coldExposureApplicable`; status data also used by `buildObservation`.
- **Ledger/NAV settlement:** NAV sums `machine.resaleValueCents` (`scoring.ts` lines 780–783); sale nets 3% commission + 15,000¢ transport (`machinery.ts#auctionSettlement` line 2106, handler lines 1520–1583).

## Entity-specific checks

- Buy debits exactly 1,500,000¢ (new) / 787,500¢ (used) once — **PASS** (source-verified arithmetic over catalog + handler).
- Unique asset, second purchase refused — **PASS** (`nextMachineId`, `DUPLICATE_EQUIPMENT`).
- Lease charges 33,750¢ through the ledger with zero-day lead — **PASS**; leased picker is not free permanent capacity (`leased: true`, zero resale, expiry repossession).
- Used condition 58 / 2,000 h genuinely lowers price, lowers `machineWorkRateFactor` and raises `breakdownHazard`: price **PASS** (787,500 < 1,500,000); hazard **PASS** (`breakdownHazard` line 301 uses `conditionFactor = (100−58)/100 = 0.42` and hours factor `min(1, 2000/10) = 1`); rate **PARTIAL** — the helper itself returns ≈0.833 at condition 58, but no live `stone_pick` rate caller reads the picker's condition (ST-RATE-IMPLEMENT, Stage 3).
- `postLedgerEntry`/`applyEffects` plus `assertStateInvariants` balance cash/asset/liability — **PASS**.
- Used NAV equals a plausible resale basis — **FAIL (ST-USED-NAV)**: 1,500,000×0.58×(1−0.4−0.1)×0.75 = 326,250¢ vs 787,500¢ paid.

## Findings

- [ST-USED-NAV](findings-and-fixes.md#st-used-nav--used-purchase-books-326250%C2%A2-nav-against-787500%C2%A2-paid) — Medium.

## Resolved since prior audit

- **COMMON-06** (recommendationId absent from closed buy schema) — resolved via `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (lines 1365–1375) and handler consumption (lines 999–1045).
- The used-unit mint now at least routes through the engine sale-quote authority rather than a condition-only multiple; the residual economic drop is tracked as ST-USED-NAV, not a duplicate report.

Back to the [pack index](README.md).
