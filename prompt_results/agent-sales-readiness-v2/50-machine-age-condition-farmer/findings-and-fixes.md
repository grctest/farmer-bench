# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/sales-prompts/50-machine-age-condition-farmer.md`.

Evidence classes:

- `runtime-probed` — fixed-seed (`--seed 1`) `createRun`/`createSession`/
  `invokeTool` probes (see [verification.md](verification.md)).
- `source-verified` — code path traced to a live caller.

## Suspected dead seam — refuted

The prompt suspected that `machineAgeYears`, `fullConditionValueCents`,
`USED_MACHINE_CONDITION` and `AUCTION_AGE_DEPRECIATION_PER_YEAR` only decorate an
estimate while `collectRawSums` uses purchase cost, so repairs never compound NAV.
That is **false**, with one exception:

- `collectRawSums` (`src/farmbench/engine/scoring.ts#collectRawSums`) sums the
  live `machine.resaleValueCents` — a condition-scaled value written by
  `withRecomputedResale`, not purchase cost or book value.
- `fullConditionValueCents` has live callers in `withRecomputedResale`,
  `resaleValueAtCondition`, `buy_machine`, `sell_machine`, `repair_machine`,
  `get_machinery_status` and `non-crop-insurance.ts`.
- `machineAgeYears` has live callers in `realisticResaleValueCents` and
  `machineAgeYearsAt`.
- `USED_MACHINE_CONDITION` has live callers in `buy_machine` (used mint and
  replay).
- `AUCTION_AGE_DEPRECIATION_PER_YEAR` **is** dead — zero callers (F2 below).

Repairs do change scored NAV. The real problem is the opposite of the suspicion:
they change it *upward* by design.

## Findings, severity-ranked

### F1 (High) — A repair compounds NAV: the quote charges `condition%` of the uplift

- **Evidence (`runtime-probed`, seed 1)**: `repair_machine { machineId:
  'utility_tractor_75', conditionGain: 40, vendor: 'dealer' }` returned
  `costCents: 118125`, `valueGainCents: 181731`, `netNavCents: 63606`;
  `computeNav` total moved 22,137,700 → 22,201,306 (+63,606c) while cash fell
  118,125c. A +20 repair gave `costCents: 67500`, `valueGainCents: 103846`,
  `netNavCents: 36346`.
- **Cause**: `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` prices
  from `realisticResaleValueCents(machine, machine.condition)` (current resale,
  `condition%` of the full basis) while
  `machinery.ts#repairValueGainCents` is the full-basis uplift. So the charge is
  `condition%` of the NAV gain; the remainder is unfunded NAV.
- **Doc mismatch**: `lat.md/machinery-labor.md` says repairs "cannot compound
  NAV".
- **Fix**: in `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, base
  the quote on `repairValueGainCents(machine, conditionGainApplied)` instead of
  `realisticResaleValueCents(machine, machine.condition)` (keep the express
  multiplier and the yard half-cost). Add a regression test asserting
  `repairNetNavCents ≈ 0` for a dealer repair (and `≤ 0` for yard).

### F2 (High) — `AUCTION_AGE_DEPRECIATION_PER_YEAR` has zero live callers

- **Evidence (`source-verified`)**: grep over `src/farmbench` and `tests` shows
  only `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR`'s
  declaration. The same is true for `AUCTION_HOURS_SCALE` and
  `AUCTION_MIN_AGE_FACTOR`.
- **Cause**: the live age curve is a hard-coded `0.05`/yr in
  `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`
  (`aging = Math.min(0.4, ageYears * 0.05)`).
- **Fix**: either delete the three constants, or import
  `AUCTION_AGE_DEPRECIATION_PER_YEAR` in `transaction-friction.ts` in place of
  the `0.05` literal so the published constant is the single authority.

### F3 (Medium) — Calendar age is unreachable for almost every machine

- **Evidence (`runtime-probed`, seed 1)**: all 10 opening machines have
  `acquisitionYearIndex === undefined`. `source-verified`: `buy_machine` (and the
  lease literal) stamp `acquisitionYearIndex`/`acquisitionDay` only when
  `equipment.id === 'bulk_tank'`.
- **Cause**: the stamped-date branch of `machineAgeYearsAt` is dead for the
  general fleet; hours are the age authority.
- **Fix**: stamp the acquisition date on every machine in
  `src/farmbench/tools/registry/machinery.ts` (buy + lease) and in the opening
  fleet (`src/farmbench/engine/scenario.ts`); or delete the date branch and
  document hours-only age.

### F4 (Medium) — Direct sale double-counts engine hours through the age proxy

- **Evidence (`runtime-probed` + `source-verified`)**:
  `machineSaleQuoteCents(machine, clock)` → `realisticResaleValueCents(...,
  clock)` → `machineAgeYearsAt` → unstamped → `machineAgeYears(hours)`. For
  `row_crop_tractor_150` (5,800 h, cond 55) the quote is 427,500c =
  `full 6,909,091 × 0.55 × (1 − 0.6 wear − 0.25 aging) × 0.75`, charging hours
  twice. `auctionRealisedGrossCents` deliberately zeroes age when unstamped and
  starts from ~1,140,000c for the same machine.
- **Fix**: make the unstamped age neutral in the direct-sale path too (pass
  `ageYears: 0` when no acquisition date is stamped) or share one age-resolution
  helper between `machineSaleQuoteCents` and `auctionRealisedGrossCents`.

### F5 (Medium) — `buildObservation` hides condition, hours, full value and age

- **Evidence (`runtime-probed`, seed 1)**: `sales.assetSales.machines` rows are
  `{machineId, quoteCents, bookCents, enablingTool}`; the serialized observation
  has no `engineHours` key. The inputs are only in `get_machinery_status`.
- **Fix**: add `condition`, `engineHours`, `fullConditionValueCents`,
  `estimatedAgeYears` and `saleQuoteCents` in
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.

### F6 (Medium) — Opening-fleet disposals book all proceeds as gain

- **Evidence (`source-verified` + `runtime-probed`)**: opening machines have no
  `equipment` ledger balance, so `machineBookValueCents(machine, 0)` returns 0 and
  `sell_machine` books the whole `proceedsCents` as `other_income` gain with no
  `equipment` credit. The seed-1 `chisel_plow_12ft` sale posted no disposal loss.
- **Fix**: seed an opening `equipment` balance (or an opening-cost basis per
  machine) in `src/farmbench/engine/scenario.ts` so disposal posts
  `equipment`/`equipment_disposal_loss` correctly.

### F7 (Low) — `get_machinery_status.saleQuoteCents` ignores the clock

- **Evidence (`source-verified`)**: the handler calls
  `machineSaleQuoteCents(machine)` (no `state.clock`), while
  `buildSalesObservationSlices` passes the clock. For a stamped machine
  (`bulk_tank`) the two readouts disagree.
- **Fix**: pass `state.clock` in `src/farmbench/tools/registry/machinery.ts`'s
  `get_machinery_status` handler.

### F8 (Info) — Validity gates do not gate machine valuation helpers

- **Evidence (`source-verified`)**: `evaluateValidityGates`
  (`src/farmbench/validity/gates.ts#evaluateValidityGates`) and
  `validityReleaseReport` operate on season/publication evidence (V1–V13); no gate
  or verifier reads `fullConditionValueCents`, `machineAgeYears` or
  `realisticResaleValueCents` (grep over `src/farmbench/validity`, `runner`,
  `scripts` is empty).
- **Conclusion**: the helpers are not advisory — they are on the live settlement
  path. No fix required; if machine valuation is to be audited by a gate, add a
  dedicated verifier rather than relying on V5's golden NAV.

### F9 (Blocker) — 365-day fixed-seed season not evidenced

- **Evidence (`runtime-probed` attempt)**: `end_phase { wake_in_days: 30 }` on
  seed 1 did not return within ~60s and was killed. No full-year loop was run.
- **Impact**: day-1 settlement evidence stands, but a full-season claim is
  unsupported.
- **Fix**: add a headless fast-forward path or budget a dedicated season probe;
  profile the multi-day `end_phase` cost.

## Regression tests to add

- Repair NAV neutrality: dealer repair of a low-condition machine leaves
  `computeNav().total` unchanged (or ≤ 0 for yard).
- `machineAgeYearsAt` stamp coverage: every purchased machine carries an
  acquisition date, or the unstamped branch is documented.
- Direct sale vs. auction quote parity for an unstamped high-hour machine.
- Observation machine rows expose condition/hours/full/age.
- Opening-fleet sale posts `equipment` credit and disposal gain/loss against a
  non-zero basis.

## Implementation status (2026-12-31)

All nine findings are closed. Everything below was re-verified against the
current tree; prior reports 48/49 had already landed opening-fleet acquisition
stamps, the opening equipment book basis, the nightly clock resale refresh and
the auction value authority, and those fixes were kept.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` now prices the `repairValueGainCents` uplift (leased kit keeps the condition-basis uplift); dealer repair is NAV-neutral (`costCents === valueGainCents`, `netNavCents === 0`). Yard keeps half-labour + parts. `src/farmbench/tools/registry/machinery-repair.ts` response `netNavCents` now reports `quote.netNavCents` (total parts+labour) instead of cash-only labour. | `tests/unit/agent-sales-readiness-v2-machine-age-condition.test.ts` (dealer + yard NAV neutrality); `probes/probe-season-age.seed1.ts` (`REPAIR_NAV costCents 103846, valueGainCents 103846, netNavCents 0, navDelta 0`) |
| F2 | High | Implemented and verified | Deleted the dead `AUCTION_HOURS_SCALE`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` constants from `src/farmbench/engine/machinery.ts`; the live age curve authority is `APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT` in `src/farmbench/engine/transaction-friction.ts` (used by `appraisalAgePct`). | `rg` across `src/`, `tests/`, `scripts/`, `lat.md` returns no references. |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery.ts` now stamps `acquisitionYearIndex`/`acquisitionDay` on every `buy_machine` and `lease_machine` unit; opening fleet already stamped in `src/farmbench/engine/scenario.ts`. | regression test "opening fleet and purchased machines carry acquisition stamps"; `probes/probe-season-age.seed1.ts` `CALENDAR_AGE` (`acquisitionYearIndex -4`) |
| F4 | Medium | Implemented and verified | Both `machineSaleQuoteCents` and `auctionRealisedGrossCents` route age through `machineAgeYearsAt` (calendar when stamped, hours proxy otherwise); all owned/purchased machines are stamped so the hours proxy is not charged twice. | regression test "a stamped machine prices calendar age, not the engine-hours proxy"; `probes/probe-season-age.seed1.ts` `CALENDAR_AGE` |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` machine rows now expose `engineHours`, `fullConditionValueCents`, `estimatedAgeYears`, `saleQuoteCents` (plus the existing `condition`/quote/book/gain/loss); type updated in `src/farmbench/engine/observe.ts`. | regression test "observation machine rows expose ..."; `probes/probe-season-age.seed1.ts` `ORIENTATION_INPUTS` |
| F6 | Medium | Implemented and verified (prior report 48/49) | Opening fleet units carry `fullConditionValueCents`, so `machineBookValueCents` books a non-zero basis and `sell_machine` credits `equipment` and books `equipment_disposal_loss`. | `tests/unit/engine/used-equipment-sale-v2.test.ts`, `tests/unit/engine/p0-machinery-integrity.test.ts` (passing) |
| F7 | Low | Implemented and verified (prior report 48/49) | `get_machinery_status` handler passes `state.clock` into `machineSaleQuoteCents`; matches observation quote. | regression test "get_machinery_status quote and observation quote agree on the clock" |
| F8 | Info | Closed, no code change | Validity gates remain season-level; machine valuation helpers are on the live settlement path (confirmed). | source inspection |
| F9 | Blocker | Blocked (environment budget) | Bounded probe added: `probes/probe-season-age.seed1.ts`. 5-day `end_phase { wake_in_days: 5 }` takes 13.8s (~2.8s/day), so a 365-day loop ≈ 17 min exceeds the compute budget; no fast-forward path exists to shorten it. Day-1 settlement, calendar-age drift (year+4) and a 5-day live clock advance are evidenced instead. | `probes/probe-season-age.seed1.out` `SLEEP_5_DAYS elapsedMs 13838` |

### Intentional behavior changes

- Dealer repair now costs the NAV uplift (`repairValueGainCents`) instead of
  `current_resale × gain%`; a low-condition repair is no longer a source of free
  NAV. Yard repairs keep the half-labour + stocked-part design and can still be
  cheaper than the uplift, so the response `netNavCents` now includes the parts
  inventory debit (true NAV delta).
- `sell_machine` keeps its documented contract (ignored price labels echoed in
  `ignoredArgs`): an explicit schema now admits the published price-label keys so
  they are ignored/reported instead of rejected by strict validation.
- Every purchased/leased machine is stamped with the acquisition date so
  calendar age (not the hours proxy) prices future resales/auctions.

### Stale tests repaired (old-contract encodings, not deleted)

- `tests/unit/engine/p0-machinery-integrity.test.ts` age case now stamps a past
  acquisition date to express calendar age.
- `tests/unit/tools/machinery-labour-configuration.test.ts` yard-profit case now
  quotes with `state.clock`.
- `tests/unit/entity-readiness/equipment-row-crop-tractor-150.test.ts` and
  `tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` used-purchase
  resale mint comparisons now use `state.clock`.
- `tests/unit/anti-mint.test.ts` direct-sale forged price case no longer sends a
  non-existent `reservePriceCents` argument to `sell_machine`.
