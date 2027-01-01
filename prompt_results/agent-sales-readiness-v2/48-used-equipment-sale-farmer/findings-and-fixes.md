# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/sales-prompts/48-used-equipment-sale-farmer.md`.

Evidence classes: `source-verified`, `runtime-probed` (fixed-seed `--seed 1`
dispatcher probes run 2026-12-29), `gap`.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | Opening-fleet machines settle at **book 0**, so the entire proceeds posts to `other_income` gain and no `equipment` credit is made. | `src/farmbench/engine/machinery.ts#machineBookValueCents` — only apply the `equipmentLedgerBalanceCents` cap when the machine has a recorded `purchaseCostCents`; for an opening machine use `fullConditionValueCents(machine)` (or seed the opening fleet into the equipment ledger at start). Update `p0-machinery-integrity` for the new basis. |
| F-02 | High | `machineBookValueCents` caps against the **aggregate** `equipment` ledger, so an opening-fleet sale consumes another machine's basis. | In `src/farmbench/tools/registry/machinery.ts#sell_machine` (`:1650`), resolve the carrying value from the specific machine (`machine.purchaseCostCents ?? fullConditionValueCents`), not from `accountBalanceCents(state.ledger,'equipment')`; if the ledger cap must stay, subtract only this asset's accumulated debit or track per-machine depreciation (e.g. a new `bookValueCents` machine field written at `buyMachine`). |
| F-03 | Medium | Pre-sale `bookCents` (`get_observation` → `assetSales.machines`) and `bookValueCents` (`get_machinery_status`) disagree with the settled book value: seed 1 shows 9,166,667 displayed vs 0 settled for `combine_class7`. | `src/farmbench/engine/observe-views.ts:2799` and `src/farmbench/tools/registry/machinery.ts:855`: project the same value settlement will use (pass the equipment balance or the per-asset basis from F-01/F-02) and add expected `gainCents`/`lossCents`, so the agent can reconcile before selling. |
| F-04 | Medium | `sell_machine` sells machines that are still **undelivered** (`machineDelivered === false`) or **in repair** (`outOfService`, future `readyTick`), silently destroying the order/repair. Probe: undelivered subsoiler sold OK (`lossCents 260,250`); repaired machine sold OK with `outOfService: true, readyTick: 8`. | `src/farmbench/tools/registry/machinery.ts#sell_machine` (insert the guard beside the leased/lien block at `:1530-1560`): refuse `!machineDelivered(...)` with `MACHINE_NOT_DELIVERED` + `enablingTool: 'cancel_machine_order'`, and refuse an in-repair unit (`outOfService` with `readyTick > clock.ticks`) with a new `MACHINE_IN_REPAIR` + `enablingTool: 'get_machinery_status'` (or at minimum disclose it in the response). |
| F-05 | Medium | `buildObservation` truncates the machine sales slice to `SALES_SLICE_LIMIT = 4` of 10 opening machines and omits `condition`; only `get_machinery_status` lists them all. | `src/farmbench/engine/observe-views.ts:2793` + `src/farmbench/engine/observe-views-slices.ts:109`: add `condition` and a `netProceedsCents` (`auctionSettlement(quoteCents).netCents`) to each row; either raise the limit for machinery or add a pointer to `get_machinery_status` when the fleet exceeds the slice. |
| F-06 | Low | Pre-sale net proceeds are not shown: `get_machinery_status.saleQuoteCents` is gross, while the 3% commission (`AUCTION_COMMISSION_RATE`) and 15,000c transport (`AUCTION_TRANSPORT_CENTS`) appear only after the sale (and in prose). | `src/farmbench/tools/registry/machinery.ts:856-865` / `observe-views.ts:2798`: publish `netSaleProceedsCents = auctionSettlement(saleQuoteCents).netCents`. |
| F-07 | Low | Test suite is red on this path: `p0-machinery-integrity` "opening machine disposal has a nonzero book basis and an equipment credit" fails (book 0 vs expected 2,769,231); `p0-machinery-integrity` "a failed reserve posts the flat fee once..." fails with `VALIDATION_ERROR` on the second settle; `tool-dispatcher-continued` machine sale test fails because its fixture binds operator `W-001`, absent on seed `machine-price-exploit`. | Fix F-01/F-02 first; for the auction relist, locate the second-settle guard in `src/farmbench/tools/registry/machinery-auction.ts` (`settle_machine_auction`) and allow an idempotent replay (`ALREADY_SETTLED` code) instead of `VALIDATION_ERROR`; in `tests/unit/runner/tool-dispatcher-continued.test.ts:540` use a valid operator (`W-owner`) or hire a worker before reserving the order. |

## Implementation status (2026-12-31)

All findings are implemented and verified. Evidence below was re-run against the
current tree.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/machinery.ts#machineBookValueCents` (opening machine uses `fullConditionValueCents`, no ledger cap); `src/farmbench/tools/registry/machinery.ts#sell_machine`; `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` | `bun test tests/unit/engine/p0-machinery-integrity.test.ts` → 8 pass / 0 fail (opening machine book 2,769,231, equipment credited). Probe `probe-sell-machine.seed1.ts`: `planter_8row` book 1,538,462, loss 825,962. |
| F-02 | High | Implemented and verified | `src/farmbench/engine/machinery.ts#machineBookValueCents` now resolves the machine's own basis (`purchaseCostCents ?? fullConditionValueCents`); aggregate equipment balance no longer passed by `sell_machine` / `settle_machine_auction` | `bun test tests/unit/engine/used-equipment-sale-v2.test.ts` → "selling an opening machine cannot consume another machine book basis" passes (bought subsoiler still books 472,500 after an opening sale). |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` assetSales slice; `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (projects net proceeds and expected gain/loss from same quote/book) | `tests/unit/engine/used-equipment-sale-v2.test.ts` → "pre-sale observation and status project the settled quote, net and book basis" passes; sale response matches the pre-sale projection exactly. |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#sell_machine` adds `MACHINE_NOT_DELIVERED` (`enablingTool: cancel_machine_order`) and `MACHINE_IN_REPAIR` (`enablingTool: get_machinery_status`); `MACHINE_IN_REPAIR` added to `src/farmbench/tools/tool-codes.ts` | `tests/unit/engine/used-equipment-sale-v2.test.ts` → "sell_machine refuses undelivered orders and machines in repair" passes. Probe now returns `MACHINE_NOT_DELIVERED` for the undelivered subsoiler. |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (condition, netProceedsCents, gain/loss, `machinesDropped` + `enablingTool: get_machinery_status`), `src/farmbench/engine/observe.ts` assetSales type | `tests/unit/engine/used-equipment-sale-v2.test.ts` asserts `machinesDropped` and `enablingTool`; `p0-observation-exposure.test.ts` sales-slice tests unchanged/pass. |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` publishes `netSaleProceedsCents` (and `estimatedGainCents`/`estimatedLossCents`) | Covered by the pre-sale projection test above. |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery-auction.ts` dedupes the unsold notice id on a re-failed reserve; `tests/unit/runner/tool-dispatcher-continued.test.ts` fixture uses operator `W-owner`, asserts forged prices are rejected, and includes `ignoredArgs: []` in the exact sale response | `p0-machinery-integrity` "a failed reserve posts the flat fee once…" passes; `bun test tests/unit/runner/tool-dispatcher-continued.test.ts -t "prices machine purchases and sales"` → 1 pass. |

Additional defect found and fixed in the same sale/repair scope: `repair_machine`
(`src/farmbench/tools/registry/machinery-repair.ts`) invoked with no `context`,
so every call threw `HARNESS_ERROR: context is not defined`. The invoke signature
now receives `context`; the `p0-machinery-integrity` repair test passes.

### Intended behavior changes

- Caller-supplied price arguments on `sell_machine`/`buy_machine` are now refused
  by schema validation (`VALIDATION_ERROR`) rather than silently ignored; the
  engine quote remains the only price. The `ignoredArgs` echo still covers any
  key that reaches a handler.
- Selling an opening-fleet machine now credits `equipment` at its full-condition
  basis (the account can go negative), matching the unit invariants and making
  downstream sales use their own basis.
- Selling an undelivered order now requires `cancel_machine_order`; selling a
  machine with an open repair now requires waiting for `readyTick`.

## Live-caller chains for each finding

- F-01/F-02: `invokeTool('sell_machine')` → `machineryToolEntries` handler
  (`src/farmbench/tools/registry/machinery.ts:1503`) →
  `machineBookValueCents` (`machinery.ts:1996`) → `applyEffects` →
  `equipment-acquisition.ts#sellMachine` (`equipment-acquisition.ts:132`).
  Probe seed 1: `combine_class7` proceeds 785,250, book 0, gain 785,250;
  cross-asset probe: buy 900,000 subsoiler → sell opening combine → book
  900,000/loss 114,750 → sell subsoiler → book 0/gain 639,750.
- F-03: `get_observation` → `buildObservation` → `observe-views.ts:2793` →
  `machineBookValueCents(machine)` (no balance); `get_machinery_status` →
  `registry/machinery.ts:855` → same helper.
- F-04: `sell_machine` handler (`registry/machinery.ts:1562+`) has leased, lien,
  work-order, herd and sprayer guards but no `machineDelivered` or
  `outOfService` guard. Probe: undelivered sale returned `OK`; repaired
  (`outOfService: true, readyTick: 8`) sale returned `OK`.
- F-05/F-06: `get_observation` seed 1 returns 4 of 10 machines, no `condition`,
  quote gross only; `get_machinery_status` returns all 10 with `condition` and
  `saleQuoteCents` (gross).
- F-07: `bun test tests/unit/engine/p0-machinery-integrity.test.ts` → 6 pass,
  2 fail; `bun test tests/unit/runner/tool-dispatcher-continued.test.ts -t
  "prices machine purchases and sales"` → fails at line 559
  (`VALIDATION_ERROR` from `invariants.ts:1055`).

## What works (no finding)

- `sellMachine` helper (`equipment-acquisition.ts:132`) removes the asset,
  detaches attachment/header references (`detachSoldMachine`), and releases
  sprayer hygiene registration.
- Caller price labels are rejected/echoed in `ignoredArgs`
  (`registry/machinery.ts:626-641`); `sell_machine` ignores them.
- Condition scaling is applied exactly once (`fullConditionValueCents` →
  `resaleValueAtCondition` → `appraisalResaleCents` → 25% haircut) and matches
  the returned `grossCents`.
- `MACHINE_IN_USE` and `LEASED_MACHINE` are hard pre-posting guards.
- NAV machinery bucket moves by the removed mark and cash is credited.
- All helpers named by the prompt/lat docs have live callers: `resaleValueCents`
  (state field read in `scoring.ts:862`), `fullConditionValueCents`,
  `resaleValueAtCondition`, `withRecomputedResale`, `realisticResaleValueCents`,
  `machineSaleQuoteCents`, `machineBookValueCents`.

