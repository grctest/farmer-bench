# Findings and fixes — used-equipment-sale farmer

Severity-ranked findings from a source-verified v2 re-analysis of the used-equipment resale loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; dispatcher registration, schema expressibility, work-order binding, ledger settlement, NAV and the committed artifact were checked. One fixed-seed `--seed 1` probe was attempted and blocked by injected `Input/output error` on `bun`/`src/**` after several retries; **no runtime result is claimed**, and no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Resale is structurally loss-making: 0.25 haircut + hours/age wear + 3% commission + flat 15,000¢ transport; profitable trading unreachable. | 2, 7, 8 |
| F-02 | Medium-High | NAV marks machinery at `resaleValueCents` (no hours/age/haircut) while sale realizes the lower `machineSaleQuoteCents`; score cannot reconcile to cash. | 3, 6, 7 |
| F-03 | Medium | `get_machinery_status`/`assetSales` book value omits the equipment-ledger cap used at settlement; displayed basis overstates what is credited. | 1, 3 |
| F-04 | Medium | `MACHINE_IN_USE` has no enabling tool or work-order id; repairing machine is not blocked from sale; lien guard is inert. | 4 |
| F-05 | Low | `equipment-acquisition.ts` header still says unwired though `buyMachine`/`sellMachine` are live; two helpers remain caller-only. | 5 |
| F-06 | Medium | Published machinery scenario uses the auction path, not `sell_machine`; no profitable resale band; baseline prose drifted. | 8 |
| F-07 | Low | No buyer-standing delta and no `navDeltaCents` in the sale result. | 6, 7 |
| F-08 | Info (works) | Single condition application from a stable basis, real book/gain/loss ledger, work-order block, caller-price-safe schema, previously dead helper now live. | 2–6 |
| F-09 | Info | Fixed-seed probe unreproducible here (EIO); all findings source-verified + committed artifact. | all |

---

## F-01 — High — resale is structurally loss-making

- **Evidence:** `machineSaleQuoteCents` (`src/farmbench/engine/machinery.ts:1132-1139`) calls `appraisalResaleCents` with `haircutPct:0.25` (`machinery.ts:1124`); `appraisalResaleCents` (`transaction-friction.ts:127-145`) subtracts hours wear and age, then the 25% haircut. `sell_machine` nets via `auctionSettlement` (`machinery.ts:1286-1305`) — 3% commission and 15,000¢ transport (`tools/registry/machinery.ts:551`). Used purchases stamp condition 58 / 2,000 h (`tools/registry/machinery.ts:430-445`), so realized proceeds are a small fraction of purchase cost. `machineFlipBot`/`transaction-friction.ts` document the anti-flip intent ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
- **Effect:** no buy/repair/resale loop can raise cash or NAV through resale; the persona's stated profit goal is structurally impossible, and the published auction scenario loses 363,522¢ on seed 1.
- **Fix:** decide product intent — document resale as deliberately loss-making and retarget the persona, or add an auditable accretive seam (maintenance/rarity premium, below-basis used purchases) routed through `transaction-friction.ts` with a calibration band.

## F-02 — Medium-High — NAV basis diverges from realized sale basis

- **Evidence:** `collectRawSums` machinery bucket is `sum(machine.resaleValueCents)` (`src/farmbench/engine/scoring.ts:384-386`), where `resaleValueCents = fullConditionValueCents × condition/100` (`machinery.ts:266-294`). `machineSaleQuoteCents` additionally applies hours/age/haircut (`machinery.ts:1132-1139`). A used condition-58, 2,000 h machine is marked ~58% of basis in NAV but realizes ~21.75% before commission/transport.
- **Effect:** repaired machines compound NAV (`repairNetNavCents` at `machinery.ts:615-623`) but the uplift is mostly lost on exit; the agent cannot reconcile score to cash.
- **Fix:** mark the machinery bucket from one engine quote or publish a reconciled `resaleValueCents`; return `navDeltaCents` from `sell_machine`.

## F-03 — Medium — displayed book value omits the ledger cap

- **Evidence:** settlement calls `machineBookValueCents(machine, accountBalanceCents(state.ledger,'equipment'))` (`tools/registry/machinery.ts:553-556`), but `get_machinery_status` calls `machineBookValueCents(machine)` with no ledger argument (`:293`), and `assetSales.machines` does the same (`observe-views.ts:816`). `machineBookValueCents` only applies the cap when the balance argument is supplied (`machinery.ts:1152-1161`).
- **Effect:** the agent sees a carrying value larger than the amount the sale will actually credit, distorting gain/loss expectations.
- **Fix:** pass the ledger balance at both observation sites and echo `equipmentLedgerBalanceCents` in the status result.

## F-04 — Medium — work-order and repair binding is under-specified

- **Evidence:** `MACHINE_IN_USE` is returned with only `{machineId}` (`tools/registry/machinery.ts:541-546`); `boundMachineIds` is live (`scheduler/work-orders.ts:1253-1265`). `lienSaleGuard` is called at `:526-540` but is a documented no-op (`lender.ts:482-496`). No gate blocks sale while `outOfService`/`readyTick` is set after a repair (`:242-249`).
- **Effect:** an agent cannot tell which work order to pause, may sell a machine mid-repair, and the covenant safeguard is inert.
- **Fix:** echo `workOrderId` + `enablingTool:'pause_work_order'`, add a `REPAIR_IN_PROGRESS` gate, and document or wire the lien seam.

## F-05 — Low — stale unwired header and caller-only helpers

- **Evidence:** `equipment-acquisition.ts:1` says `@intentional-unwired`, but `buyMachine` is called at `tools/registry/machinery.ts:481-483` and `sellMachine` at `:608-610`. `leaseMachineCostCents` (`:66-71`) and `contractorHireCents` (`:74-79`) have no production caller. `sellMachine` still adds a raw `proceedsCents` to cash when `cashAlreadyPosted` is not set (`:55-61`).
- **Effect:** docs mislead readers about which acquisition code is authoritative, and a bare helper call could mint cash.
- **Fix:** correct the header, require engine-derived proceeds or `cashAlreadyPosted`, and wire/delete the two unused helpers.

## F-06 — Medium — wrong artifact path and stale prose

- **Evidence:** `docs/reference/scripted-year-baseline.json` publishes `machinery_resale_auction` with `profitCents:-363522` driven by `list_machine_auction`/`settle_machine_auction` (`src/farmbench/runner/scripted.ts:1139-1155`), not `sell_machine`. `README.md:3` and `lat.md/validity-evidence.md:11` quote figures that differ from the JSON's −470,673 / +883,993 / +1,511,275¢.
- **Effect:** no committed seller-tool evidence or profitable equipment-trading band.
- **Fix:** add a `used_equipment_sale` mechanic scenario exercising `buy_machine → repair_machine → sell_machine` and publish cash/equipment/NAV/gain-loss; reconcile prose.

## F-07 — Low — no standing or NAV delta in result

- **Evidence:** `sell_machine` result data (`tools/registry/machinery.ts:614-629`) has basis/gain/loss but no `navDeltaCents` and no `adjustReputation` call; the reputation import is used only by contractor tools (`:55-58,1346,1431`), unlike the auction settlement result which publishes richer data.
- **Effect:** no buyer-standing signal and no score reconciliation from the tool response.
- **Fix:** add `navDeltaCents` and a bounded counterparty standing delta, or document machinery as cash-only.

## F-08 — Info (verified working, no fix required)

- Condition applied exactly once from a stable basis: `fullConditionValueCents`/`resaleValueAtCondition`/`withRecomputedResale` (`machinery.ts:256-296`) and `machineSaleQuoteCents` (`:1132-1139`); v1's quadratic double-scaling is gone.
- Opening book value is non-zero: `fullConditionValueCents` stamped at `scenario.ts:361-363`; `machineBookValueCents` (`machinery.ts:1147-1162`) uses it for opening fleet.
- `MACHINE_IN_USE` blocks sale (`tools/registry/machinery.ts:541-546`); registered code at `tool-codes.ts:282`.
- Caller-price-safe: `sell_machine` reads only `machineId`; fallback schema has no price key; handler prices from the engine (`tools/registry/machinery.ts:517-551`).
- `sellMachine`/`buyMachine` are live (`equipment-acquisition.ts:42-63`; `tools/registry/machinery.ts:481-483,608-610`); balanced cash/equipment/gain/loss posting via `applyEffects` (`:553-606`).
- Result echoes all pricing terms (`:614-629`); 1460-tick clock intact ([[lat.md/simulation#Phase clock]]).

## F-09 — Info — fixed-seed probe unreproducible here

- **Evidence:** one `--seed 1` probe was attempted via `node_modules/.bin/bun`. `bun --version` succeeded, but `bun run farmbench run --seed 1` and inline `createRun`/`invokeTool` imports failed repeatedly with `Input/output error` on the bun executable and `src/**`. No runtime result was observed.
- **Effect:** no runtime evidence is claimed; all findings stand on source-verified caller chains plus the committed artifact. This is an infrastructure fault, not a source defect.
- **Fix:** re-run the probe on a stable filesystem and compare the final hash to `docs/reference/scripted-year-baseline.json`; no source change is warranted.

## Resolved since v1

- **Condition applied twice at settlement** (v1 F-01) fixed: `machineSaleQuoteCents` uses `resaleValueAtCondition` once (`machinery.ts:1132-1139`); `sell_machine` no longer has the extra `×condition/100×0.75` (`tools/registry/machinery.ts:548-552`).
- **Zero opening-machine book value** (v1 F-03) fixed: `machineBookValueCents` uses `fullConditionValueCents` for opening fleet (`machinery.ts:1147-1162`; `scenario.ts:361-363`).
- **Orientation blind to resale/book** (v1 F-04) fixed: `get_machinery_status` exposes quote/book/resale/age (`tools/registry/machinery.ts:291-299`) and `assetSales.machines` exposes quote/book/enabling tool (`observe-views.ts:810-822`).
- **Documented acquisition helpers dead** (v1 F-05) partially fixed: `buyMachine`/`sellMachine` are now live (`tools/registry/machinery.ts:481-483,608-610`); two pricing helpers remain caller-only (F-05 above).
- **No gain/loss fields in result** (v1 F-07) fixed: `sell_machine` echoes `bookValueCents`, `gainCents`, `lossCents` and more (`tools/registry/machinery.ts:614-629`).

## Recommended fix order

1. **F-01** — resolve the product intent on loss-making resale; without an accretive seam the persona cannot succeed.
2. **F-02** — reconcile NAV and realized sale bases and return `navDeltaCents`.
3. **F-03** — pass the ledger cap into displayed book values so the agent can plan from correct numbers.
4. **F-04, F-05** — enrich work-order/repair/lien gates and correct the helper documentation.
5. **F-06, F-07** — add a seller-tool mechanic scenario, reconcile baseline prose, and add standing/NAV result fields.
6. **F-08** — preserve the verified condition/binding/settlement mechanics; rerun the probe on stable storage.
