# Findings and fixes — used-equipment sale farmer

Severity: **High** = wrong settlement, broken accounting or an unreal asset priced as real; **Medium** = a gate/refusal/route that misleads or blocks an agent, or a persona that cannot work; **Low** = readout inconsistency, seam risk or polish.

Evidence keys: `P` = fixed-seed dispatcher probe (`probes/probe-sell-machine.seed1.out`, seed `1`); `C` = code chain; `R` = committed 365-day reference artifact `docs/reference/scripted-year-baseline.json`.

---

## H1 — Disposal book basis is not a carrying value; it drives `equipment` negative and later books phantom gains

**Severity: High.**
**Evidence: P, C.**

`src/farmbench/tools/registry/machinery.ts#sell_machine` (1525–1530, 1541–1568) sets
`book = machineBookValueCents(machine, accountBalanceCents(ledger,'equipment'))`.
`src/farmbench/engine/machinery.ts#machineBookValueCents` (1918–1933) returns `fullConditionValueCents` when the machine has no `purchaseCostCents` (every opening-fleet machine: `src/farmbench/engine/scenario.ts` 586–640, and the opening ledger at 675–696 has no equipment debit).

Probe: `combine_class7` had NAV mark 825,000¢, book 9,166,667¢, proceeds 785,250¢ → posted loss **8,381,417¢** while NAV moved **−39,750¢**; the `equipment` account moved **0 → −9,166,667¢**. Second sale → −10,705,129¢. Then an undelivered `subsoiler` bought for 900,000¢ sold with `bookValueCents: 0` and `gainCents: 639,750` (pure `other_income`), while real cash fell 260,250¢.

**Fix (do all):**
1. `src/farmbench/engine/scenario.ts` starting-fleet construction: stamp `purchaseCostCents` on each opening machine equal to its opening NAV mark (or catalog anchor), and post a matching `equipment` debit against `owner_equity` in the opening ledger entry (675–696), so the ledger opening agrees with the machinery NAV.
2. `src/farmbench/engine/machinery.ts#machineBookValueCents`: replace the fleet-wide `min(basis, equipmentLedgerBalanceCents)` with a per-machine cost lot (machine id keyed), floored at 0 per machine; never return 0 because another sale drove the fleet account negative.
3. `sell_machine`: credit `equipment` at most by its non-negative balance and route the remainder to a named opening-basis account (e.g. `owner_equity` or `opening_disposal_loss`), not `equipment_disposal_loss`.
4. Add an invariant/probe: for every disposal, `|posted gain/loss| ≤ |NAV delta| + commission + transport + tolerance`, and `equipment ≥ 0` after a sale.

---

## H2 — `sell_machine` settles machines that have not been delivered

**Severity: High.**
**Evidence: P, C.**

`sell_machine` (`machinery.ts` 1466–1520) never calls `machineDelivered` (`machinery.ts` 710–718). `buy_machine` appends the machine to the fleet immediately with `availableYearIndex/Day` (1229–1237, `buyMachine` at 1268–1270), and `cancel_machine_order` exists to reverse an undelivered order (delivery check at 1339). Probe: `subsoiler` bought day 1, `delivered: false`, `availableDay: 8` → sold day 1 for 639,750¢. With `financed: true` (`issueTermLoan` at 1128–1134) the term loan is untouched by the sale, so debt survives the asset.

The auction list path has the same absence of a delivered check (`machinery-auction.ts` 37–130).

**Fix:** in `sell_machine` and `list_machine_auction`, before pricing:
```ts
if (!machineDelivered(machine, state.clock.yearIndex, state.clock.day)) {
  return { state, code: 'MACHINE_NOT_DELIVERED',
           data: { machineId, enablingTool: 'cancel_machine_order' } };
}
```
`MACHINE_NOT_DELIVERED` is already a registered code (`src/farmbench/tools/tool-codes.ts:320`) used by `machinery-configure.ts` and others. If financed, `cancel_machine_order` already reverses principal + accrued interest (1362–1453), which is the correct path.

---

## M1 — Work-order binding ignores attachments and headers

**Severity: Medium.**
**Evidence: C.**

`sell_machine` checks only `boundMachineIds(state.workOrders)` (`machinery.ts` 1504). A live order also binds `configuredAttachmentId` (`work-orders.ts:479`, set at `registry-work-order-activation.ts:1094`, checked at activation 1023–1028 via `boundAttachmentIds`, `work-orders.ts` 1805–1815) and `configuredHeaderId`/`effectData.headerId` (`machinery-system.ts` 243–252, `machine-capability.ts` 839–876). Selling a header/implement out from under an active order leaves a dangling binding and a later capability failure. The auction outlets share the gap.

**Fix:** extend the `MACHINE_IN_USE` predicate in `machinery.ts` (1504) and `machinery-auction.ts` (57, 181, 445) to `boundAttachmentIds(state.workOrders)` and header ids, returning the holding order ids and `enablingTool: 'cancel_work_order'`.

---

## M2 — Lien refusal always names `release_lien`, even when the next step is `pay_off_lien`

**Severity: Medium.**
**Evidence: C.**

`lienSaleGuard` returns the correct next tool through `lienSaleDecision` (`src/farmbench/engine/lender.ts` 856–871): `pay_off_lien` until a payoff is posted, then `release_lien`. `sell_machine` discards it and hardcodes `enablingTool: 'release_lien'` (`machinery.ts:1500`); the auction paths do the same (`machinery-auction.ts` ~199–205, 456–469).

**Fix:** `enablingTool: lien.enablingTool ?? 'release_lien'` in every machinery outlet (or reuse `lienSaleStatusForLot` directly).

---

## M3 — `LEASED_MACHINE` points at a land-lease tool that cannot terminate a machine lease

**Severity: Medium.**
**Evidence: C.**

`LEASED_MACHINE` returns `enablingTool: 'terminate_lease'` (`machinery.ts:1485`; `machinery-auction.ts:441`). `terminate_lease` (`src/farmbench/tools/registry/leases.ts` 2028+) only reads `state.leases.agreements` (land leases) and returns `UNKNOWN_LEASE` for a machine lease. Machine leases end by expiry through the Night pass (`machinery-system.ts` 1623–1629, `finance/obligations-night.ts` 557); no public early-return tool exists.

**Fix:** either add a `return_leased_machine` action in `machineryToolEntries` (settling the lease obligation the way `machineryLeaseNight` does), or change the hint to `get_machinery_status` with the published expiry day and state that the unit cannot be sold before expiry.

---

## M4 — Buy → repair → sell is structurally loss-making, and no committed 365-day evidence covers it

**Severity: Medium (persona viability).**
**Evidence: P, R, C.**

- Direct sale: 25% haircut × wear/age, then 3% commission + 15,000¢ transport (`realisticResaleValueCents` 580–595, `auctionSettlement` 2106–2125). Probe: 900,000¢ new machine → 639,750¢ same day.
- Repair: quote 1,100,000¢ vs resale gain 275,000¢ for +20 condition on the probe combine (`dealerRepairQuoteCents` 1062–1072 vs `repairValueGainCents` 1078–1091).
- No dealer standing, negotiation or receivable: `COUNTERPARTY` has no dealer key (`src/farmbench/engine/reputation.ts` 16–40).
- `R`: the only committed 365-day artifact (seeds 1/2/3) never calls `sell_machine` and is unprofitable on all three seeds (−23,045,970 / −27,508,202 / −16,597,981¢). The only fleet-selling year-loop driver (`cash_out`, `lifecycle-drivers.ts` 1046–1058) has a provisional 0.3–2× band (`lat.md/runner-scripts.md#Lifecycle drivers`).

**Fix (choose a contract):**
- If trading should be viable: make the resale haircut apply to the *dealer spread* rather than stacking with a repair quote priced at pre-haircut value; add a dealer bid / auction demand curve that can clear above carrying cost for low-hour, high-condition machines; and recalibrate `machineFlipNetCents` deliberately.
- If liquidation is the intended contract: say so in the prompt and tool description, remove "turning a profit" from the persona, and set the driver bands to the measured liquidation outcome.
- In either case, commit a fixed-seed 365-day scripted artifact that actually sells, repairs and auctions machines (see `08-settlement-and-evidence.md`).

---

## L1 — `get_machinery_status` quotes with the hours-proxy age; settlement uses calendar age

**Severity: Low.**
**Evidence: C.**

`machinery.ts:816` calls `machineSaleQuoteCents(machine)` (no `asOf` → `machineAgeYears(engineHours)`), while 819 publishes `estimatedAgeYears` from `machineAgeYearsAt(machine, state.clock)` and `sell_machine` (1522) passes `state.clock` (calendar age when an acquisition stamp exists; `machineAgeYearsAt` 1859–1890).

**Fix:** pass `state.clock` at 816 (and at any other readout), or make `withRecomputedResale` and settlement both use one age authority.

---

## L2 — Auction observation estimate and auction settlement use different book bases

**Severity: Low.**
**Evidence: C.**

`sales.auctions.machines[].bookCents` uses `machineBookValueCents` (`observe-views.ts` 1507–1527), while `settle_machine_auction` passes `fullConditionValueCents` into `auctionRealisedGrossCents` (`machinery-auction.ts` 213–230); `lat.md/machinery-labor.md#Acquisition and auctions` acknowledges the divergence. A reserve chosen from the display can fail unexpectedly.

**Fix:** build the observation row from the same `auctionHammerWithReserve` input chain as settlement.

---

## L3 — Selling a machine with an open shop job silently strands the prepaid repair

**Severity: Low.**
**Evidence: C.**

`openRepairJob` marks a machine `outOfService` and charges up front; `sell_machine` does not check `shop.jobs`, and `completeRepairJob` (`src/farmbench/engine/shop.ts` 426–466) maps over machines, finds none, and still marks the job complete.

**Fix:** refuse the sale while an open job names the machine (`enablingTool: 'manage_shop'`), or transfer/refund the job.

---

## L4 — A `proposed` work order keeps a dangling machine reference after the sale

**Severity: Low.**
**Evidence: C.**

`createWorkOrder` stamps `machineId` on a `proposed` order (`work-orders.ts` ~643), and `proposed` is not in `RESOURCE_HOLDING_STATUSES` (1759–1765), so `boundMachineIds` does not block the sale. The proposal can never activate afterwards.

**Fix:** block on any non-terminal order that references the machine, or cancel such proposals atomically in the sale.

---

## L5 — The observation sale slice omits `condition`

**Severity: Low.**
**Evidence: C.**

`sales.assetSales.machines` publishes only `machineId`, `quoteCents`, `bookCents`, `enablingTool` (`observe-views.ts` 1889–1899); condition lives in the separate `infrastructure.machines` slice (`projectInfrastructureView`, ~2802–2822).

**Fix:** add `condition`, `fullConditionValueCents` and `delivered` to the slice.

---

## L6 — The engine `sellMachine` helper holds no gate; every check lives in one handler caller

**Severity: Low (seam risk).**
**Evidence: C.**

`src/farmbench/engine/equipment-acquisition.ts#sellMachine` (78–99) removes the machine and credits cash with no leased/lien/bound/undelivered check and no gain/loss posting. It is not exported from the public barrels, and its only production caller is `machinery.ts:1580`, so there is no bypass today.

**Fix:** rename it to `removeMachineFromFleet` (making its narrow role explicit) or move the gate + posting into the helper so a second caller cannot skip them.

---

## What passed

- `sell_machine` is registered, provider-visible, phase-gated, dispatcher-reachable and dry-run wrapped (`machinery.ts` 1457–1606; probe `OK`).
- Caller-supplied prices are ignored and echoed (`IGNORED_SELL_MACHINE_PRICE_KEYS` 619–631; probe `ignoredArgs: ["priceCents"]`).
- Condition scales the quote linearly from a stable full-condition basis (`resaleValueAtCondition` 506–518; probe ladder).
- Work-order binding blocks explicit resource-holding statuses with order ids (`boundMachineIds` 1798–1802; `MACHINE_IN_USE` 1504–1519).
- The sale is NAV-real: machinery bucket −mark, cash +proceeds, total NAV −fees (probe).
- Leased and liened machines are refused before cash moves.
- Auction listings for the sold machine are closed (`closeMachineAuctionListings`, 1584).
