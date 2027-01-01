# Findings and fixes

Re-derived on 2026-12-28 from the current source tree for
`prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md`.

Evidence classes: `source-verified` for all code claims; `source-derived arithmetic` for the
economic findings; no runtime probe was executed (runtime behaviour remains **not re-probed**).

Severity scale used: **Critical** (core-loop blocker / state corruption / harness crash / money
mint), **High** (advertised capability dead, materially misleading, economically exploitable, or
major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction),
**Low** (localized schema/document/helper drift).

---

## VA-01 — Critical — Post-harvest line id reuse crashes the next invariant tick

**Evidence (source-verified).**
`buildPostharvestLine` derives the line id from live lines only:

- `src/farmbench/engine/postharvest.ts#buildPostharvestLine` (`:387`) computes
  `nextLineIndex` by scanning `postharvest.lines` and builds `POST-${year}-${n}`.
- `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine` (`:472`, return at
  `:518-529`) removes the line from `postharvest.lines` but **retains** the shared `structures`
  row so `sell_structure` can salvage it.
- `src/farmbench/engine/state/invariants.ts#assertStructures` (`:885`) rejects duplicate
  structure ids; `src/farmbench/engine/tick.ts` (`:122`) runs `assertStateInvariants` on every
  tick by default.

Sequence: build `wash_pack` (id `POST-0-1`, structure `POST-0-1`) → decommission → build
`wash_pack` again in the same crop year → new line id is `POST-0-1` → duplicate structure id →
next tick throws `TypeError: structure POST-0-1 is invalid`. This is the advertised
decommission → rebuild workflow.

By contrast, `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` persists a
`lineHighWater` (`:811-826`, `ValueAddedState.lineHighWater`) precisely to prevent reusing a
decommissioned line's id.

**Fix.**
Add a persisted `lineHighWater?: number` to `PostharvestState` (mirroring
`ValueAddedState`), written by `buildPostharvestLine` and read as the floor for
`nextLineIndex`; also include `state.structures` ids in the scan. Update
`assertPostharvestState` (`src/farmbench/engine/state/invariants-extra.ts:168`) to validate the
high-water mark and line-id uniqueness.

**Regression scenarios.**
- Positive: build `wash_pack` → `decommission_postharvest_line` → `build_postharvest_line`
  (`wash_pack`) in the same year → advance one tick → succeeds with a new id and two distinct
  structure rows (then `sell_structure` releases the retired one).
- Negative: a second build of the same kind still returns `ALREADY_INSTALLED` without a ledger
  posting; a hand-crafted duplicate line id still fails the invariant.

---

## VA-02 — High — `butter` is loss-making at every published channel; `cheese` is payback-infeasible

**Evidence (source-derived arithmetic from engine constants).**
`src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:61`) with
`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:403`) and the catalog raw prices
(milk 19 c/lb → 41.89 c/kg; `products/livestock.json`):

- `butter`: yield 0.045, labour 9 min/kg → 225 c/lang, energy 260 c/kg. Cost per kg milk =
  485 + 41.89 = 526.89 c; register revenue = 0.045 × 9,500 = 427.50 c → **−99.39 c/kg milk**.
  With the highest catalog channel premium (direct_csa 22%, standing 100) the price is
  11,590 → revenue 521.55 c → still **−5.34 c/kg milk**. No channel makes butter profitable.
- `cheese`: yield 0.11, labour 18 min/kg → 450 c/kg, energy 420 → cost 911.89 c/kg milk,
  revenue 935 → margin +23.11 c/kg milk (2.5%). At the 120 kg/day cap that is ≈1.01 M c/year
  against 9.0 M c capital — ~8.9 years payback, beyond the horizon.

This contradicts the `PROCESSING_LINES` comment "calibrated to recover the raw input plus
labour/energy for a conforming batch sold inside its shelf life, leaving a modest margin".

**Fix.**
Recalibrate `butter.salePriceCentsPerKg` (break-even at register needs ≈11,800 c/kg before
premium), and raise `cheese.salePriceCentsPerKg` or reduce `labourMinutesPerKg`/`energyCentsPerKg`
so the register margin covers a fair share of capital inside one year. Add a unit test that walks
every `PROCESSING_LINES` entry against the catalog raw price and asserts a positive contribution
margin at the register price.

**Regression scenarios.**
- Positive: for each line, `revenue(1 kg input) > labour + energy + rawCost(1 kg input)` with the
  catalog base price, and the cheese payback at full capacity is < 365 days.
- Negative: lowering a line's price below break-even fails the calibration test.

---

## VA-03 — Medium — `record_isolation` returns `OK` for an unknown lot or field

**Evidence (source-verified).**
`src/farmbench/tools/registry/markets-specialty.ts#record_isolation` (`:705-760`) accepts any
finite `distanceM` and a non-empty `fieldId`/`lotId`, builds the identity patch, and calls
`withFieldIdentity` / `withLotIdentity` (`:163-196`). Both helpers return the input state
unchanged when the id is not found. The handler nevertheless returns `code: 'OK'` with
`isolationMet: true`.

An agent recording isolation for a mistyped id or a lot that does not exist yet receives a false
compliance success; the gate later fails closed because the real lot has no identity record.

**Fix.**
Validate the id against `state.fields` / `state.inventory` before writing and return
`UNKNOWN_ID` with `enablingTool: 'get_fields'` or `'get_inventory'`. Only write and return `OK`
when at least one target matched.

**Regression scenarios.**
- Positive: `record_isolation` on a real lot persists `isolationDistanceM`; a subsequent
  `settle_specialty_contract` sees `isolationMet: true`.
- Negative: `record_isolation lotId=NO-SUCH-LOT` returns `UNKNOWN_ID` with state unchanged.

---

## VA-04 — Medium — finished-good storage-condition shelf-life multiplier is unreachable

**Evidence (source-verified).**
`src/farmbench/engine/value-added-processing.ts#finishedShelfLifeMultiplier` (`:614`) returns
1.5/1.2/0.75 based on the holding structure's temperature when the lot carries a
`storageStructureId` and a non-failed structure. No public tool can assign a `storageStructureId`
to a `processed_*` kg lot:

- `hold_flowers` (`src/farmbench/tools/registry/storage.ts:1884`) rejects any lot that is not an
  ornamental bunch (`NON_ORNAMENTAL_LOT`).
- The grain bin path requires bushel grain lots and the root path requires root crops
  (`storage.ts` store/transfer branches).

So the multiplier always evaluates to 1 for finished goods and the "storage conditions" leg of
the shelf-life loop is dead. Only `packaged` (+7 days for 3 c/kg) moves shelf life.

**Fix.**
Add an explicit cold-storage placement for finished goods (e.g. `manage_storage
action=hold_finished_good` or a dedicated tool) that accepts a `processed_*` kg lot up to the
structure's capacity and stamps `storageStructureId` (a `flower_cooler`/cold room); or gate the
multiplier to structures that can actually receive finished goods and expose the enabling tool
from `get_value_added_status`.

**Regression scenarios.**
- Positive: process a batch, place it in a working cooler via the new route, and observe
  `effectiveShelfLifeDays` = 1.5 × base in `get_value_added_status`.
- Negative: without a cooler (or with a failed structure), the multiplier stays 1.0.

---

## VA-05 — Medium — value-added expiry deadlines go stale and lack an enabling tool

**Evidence (source-verified).**
`src/farmbench/engine/value-added-processing.ts#recordNightNotice` (`:353`, mirror at `:388`)
adds a row to `state.scheduled` with `kind = 'value_added_expiry_deadline'` (or
`value_added_cure_deadline`, `value_added_batch_expired`). No sale or disposal path removes that
row. `observe-views.ts` (`:7672-7690`) converts every `state.scheduled` row into a deadline via
`scheduledDeadline` (`observe-alerts.ts:736`), which does not attach an `enablingTool` for these
kinds. After the lot is sold or disposed the deadline wall still shows an overdue row.

**Fix.**
Prune the mirror when the batch leaves `valueAdded.batches` (in
`src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` and in the sale paths
that drop batches) or filter mirrors whose batch id is no longer live inside
`observe-alerts.ts#scheduledDeadline`; also map the three value-added kinds to
`sell_direct` / `dispose_expired_finished_good`.

**Regression scenarios.**
- Positive: on a pre-expiry Night the deadline row appears with enabling `sell_direct`; after
  the lot is sold the next observation no longer shows it.
- Negative: a live batch inside the warning window still shows its deadline.

---

## VA-06 — Medium — `settle_specialty_contract` cannot price `processed_*` lots

**Evidence (source-verified).**
`src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (`:828`) checks
`finishedGoodSaleGate` for `processed_*` lots (`:1004`), then computes
`const marketPriceCents = marketPrice(market, marketCrop(lot.productId)) ?? 0` (`:1346`).
`src/farmbench/engine/markets.ts#marketPrice` (`:659`) returns `state.pricesCents[crop] ?? 0`, and
no `processed_*` price exists in the catalog or market state (checked: no `processed_` entry in
`src/farmbench/catalog/data/`). The function therefore returns `INVALID_SALE` ("no market price
available") for every finished good, and there is no published specialty programme whose crop
scope accepts a `processed_*` product.

**Fix.**
Either (a) reject `processed_*` lots early in `settle_specialty_contract` with a specific code and
`redirect: ['sell_direct', 'sell_product']`, or (b) when an explicit `processed_*` programme
exists, resolve `marketPriceCents` from `finishedGoodPriceCentsPerKg(lot.productId)` and keep the
existing IP/premium stages. Do not leave the `finishedGoodSaleGate` branch as an unreachable
check.

**Regression scenarios.**
- Positive: a processed lot with a matching programme settles at the register-based price with
  the IP premium, or is redirected with a clear code.
- Negative: an expired processed lot still returns `EXPIRED_PRODUCT` before any price logic.

---

## VA-07 — Low — expiry-day wording and disposal precondition disagree with the gate

**Evidence (source-verified).**
`src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (`:2540`) includes batches with
`daysToExpiry >= 0 && daysToExpiry <= 7` and, for `daysToExpiry === 0`, recommends
`enablingTool: 'sell_direct'` — but on that day `finishedGoodSaleGate` already returns
`EXPIRED_PRODUCT`. `get_value_added_status` (`tools/registry/value-added-processing.ts:193`)
sets `spoiled: true` / `dispose_expired_finished_good` only after the Night pass stamps
`batch.spoiled`, while `disposeExpiredFinishedGood` (`value-added-processing.ts:1413`) refuses
`PRECONDITION_FAILED` until `batch.spoiled === true`.

**Fix.**
Use `now >= expiry` to choose the disposal hint in `valueAddedAlerts` and `get_value_added_status`,
and treat `now >= expiryOrdinal` as a disposal precondition in `disposeExpiredFinishedGood`
(not only `batch.spoiled`).

**Regression scenarios.**
- Positive: on the expiry day, `get_value_added_status` reports `spoiled: true` +
  `dispose_expired_finished_good`, and disposal succeeds.
- Negative: a non-expired batch still returns `PRECONDITION_FAILED` on disposal.

---

## VA-08 — Low — unnamed `processed_*` limit orders can never fill

**Evidence (source-verified).**
`src/farmbench/tools/registry/markets.ts#place_limit_order` (`:473`) rejects a named non-bushel
lot (`:573-586`) but an unnamed `productId: 'processed_cheese'` order passes because
`parkedLot` is undefined and `bushelOnlyCropBlock` only blocks flower crops. At the Night close,
`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` (`:1862`) prices with
`spotQuoteForLot` (`:1962`), which returns 0 for processed ids, so the order can never cross and
simply expires.

**Fix.**
In `place_limit_order`, reject a `productId` starting with `processed_` with a redirect to
`sell_direct` / `sell_product`.

**Regression scenarios.**
- Positive: placing a limit order for `processed_cheese` returns a redirect and does not create
  a scheduled row.
- Negative: a bushel crop limit order still rests and can fill.

---

## VA-09 — Low — post-harvest expiry alert off-by-one and misleading tool hint

**Evidence (source-verified).**
`src/farmbench/engine/observe-alerts.ts#postharvestAlerts` (`:2803`) alerts on graded lots when
`ageDays > shelfLife`; the sale gate (`gradedLotExpired`, `value-added-processing.ts:451`) and
the Night pass (`advancePostharvestNight`, `:759`) treat `ageDays >= shelfLife` as expired.
An unspoiled lot on its expiry day is blocked at sale but gets no alert, and the non-spoiled
alert message recommends `sell_direct`.

**Fix.**
Change the alert condition to `ageDays >= shelfLife` and compute its enabling tool with the same
`gradedLotSaleGate` outcome (blocked → `dispose_expired_finished_good`).

**Regression scenarios.**
- Positive: a graded lot on expiry day produces the alert with the disposal tool.
- Negative: a lot one day inside the window gets no alert.

---

## Notes

- No money-mint path was found in the current source: caller prices are ignored/echoed at every
  finished-good outlet, the register price is engine-owned, the ledger is balanced, and the
  expiry write-down is cash-neutral and applied once.
- Prior audit report contents were overwritten with current source-derived findings.
- Runtime probes (fixed-seed dispatcher runs) were not performed; all runtime behaviour remains
  **not re-probed**.


---

# Implementation status (2026-12-31)

All findings were re-verified against current source before remediation. Three
were already fixed by intervening work (VA-03, the disposal-precondition half of
VA-07, and the butter price half of VA-02) and are recorded as verified with
their existing evidence.

| ID | Severity | Status | Files / symbols changed | Evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| VA-01 | Critical | Implemented and verified | `src/farmbench/engine/postharvest.ts` (`PostharvestState.lineHighWater`, `buildPostharvestLine`, `decommissionPostharvestLine`, `processHarvestLot`); `src/farmbench/engine/state/invariants-extra.ts` (postharvest line-id uniqueness + high-water invariant) | `tests/unit/engine/structure-line-lifecycle.test.ts` — "VA-01: a rebuilt post-harvest line after decommission allocates a fresh id", "negative: a hand-crafted duplicate post-harvest line id fails the invariant" | Post-harvest line ids now allocate from a persisted high-water mark that also scans retained structure rows; duplicate line ids fail the state invariant. |
| VA-02 | High | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES.cheese.salePriceCentsPerKg` 8500→11000); `src/farmbench/catalog/data/markets/markets.json` (`processed_cheese.price_cents_per_kg` 8500→11000); stale expectations updated in `tests/unit/agent-sales-readiness-v2-value-added.test.ts` | `tests/unit/engine/value-added-processing.test.ts` — "milk, produce and meat lines recover raw cost and pay back inside 365 days" | Cheese register price raised to 11,000 c/kg so cheese clears raw input + labour/energy and pays back capital inside 365 days; butter was already recalibrated to 13,500 c/kg. |
| VA-03 | Medium | Implemented and verified (pre-existing fix in current source) | None required this pass. Verified `src/farmbench/tools/registry/markets-specialty.ts#record_isolation` validates ids and returns `UNKNOWN_FIELD` / `UNKNOWN_LOT` before mutating state | `tests/unit/engine/ip-identity-preserved-settlement.test.ts` — "record_isolation rejects unknown ids and geometry-impossible distances" (passes) | None. |
| VA-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/storage.ts` (`MANAGE_STORAGE_ACTIONS`, `holdFinishedGood`, `manage_storage` dispatch + description); `src/farmbench/tools/registry/value-added-processing.ts` (`get_value_added_status` finished lots expose `storageEnablingTool` or `coldHoldingStructureId`/`holdingTempC`); `src/farmbench/tools/registry/structures.ts` (`structureInUse` blocks sale of a structure holding a finished good) | `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` — VA-04 positive and negative tests | New public `manage_storage action=hold_finished_good` places a `processed_*` kg lot in a serviceable cold-holding structure up to the structure's capacity and stamps `coldHoldingStructureId`, making `finishedShelfLifeMultiplier` reachable. |
| VA-05 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`advanceProcessingNight` prunes stale value-added `state.scheduled` mirrors); `src/farmbench/engine/observe-alerts.ts` (`scheduledDeadline` maps the three value-added kinds to `sell_direct` / `dispose_expired_finished_good`) | `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` — VA-05 test | Deadline mirrors for sold/disposed batches are removed on the next Night pass and now carry an enabling tool. |
| VA-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets-specialty.ts` (`settle_specialty_contract` rejects non-blocked `processed_*` lots with `VALIDATION_ERROR` + `redirect: ['sell_direct', 'sell_product']` after the finished-good sale gate) | `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` — VA-06 test | Specialty settlement now fails fast with a clear redirect for finished goods while keeping `EXPIRED_PRODUCT` ahead of price logic. |
| VA-07 | Low | Implemented and verified (disposal precondition was already fixed in current source) | `src/farmbench/engine/observe-alerts.ts` (`valueAddedAlerts` treats `daysToExpiry <= 0` as expired and names `dispose_expired_finished_good`; pending window is `daysToExpiry >= 1`); `src/farmbench/tools/registry/value-added-processing.ts` (`get_value_added_status` marks expired lots `spoiled` with the disposal tool) | `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` — VA-07 test | On the expiry day the status and alert both name disposal; disposal remains aligned with the sale gate's `now >= expiry` boundary. |
| VA-08 | Low | Implemented and verified | `src/farmbench/tools/registry/markets.ts` (`parkRestingOrder` rejects `processed_*` product/lot with `VALIDATION_ERROR` + redirect) | `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` — VA-08 test | A processed finished-good limit/stop order is refused at placement instead of resting until expiry. |
| VA-09 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`postharvestAlerts` uses `gradedLotExpired`, the same expiry authority as the sale gate, and names `dispose_expired_finished_good` for expired lots) | `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` — VA-09 test | Graded-lot expiry alert fires on the expiry day (`ageDays >= shelfLife`) and recommends disposal, matching the sale gate. |

## Verification commands and results

See [verification.md](verification.md) for the exact commands and outputs run on
2026-12-31.
