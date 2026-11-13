# 25 — Markets, Logistics, Safety, Waste, Info (remaining wiring)

Merged best-concept items: M7-05/06 remainder, M7-07/37 remainder, M7-08 remainder, M7-18 remainder, M7-20 remainder,
M7-23 remainder, M7-25 remainder, M7-29 remainder, M7-32 remainder, M7-33 remainder, M7-39 remainder, M7-40 remainder,
M7-41 remainder, M7-42 (done — guard), dryer/storage (done — guard).
Lane: coding. Rate calibration lives in [10](10-external-review-queue.md).

## Owned files (exclusive)

`engine/market-system.ts`, `engine/markets.ts`, `engine/market-channels.ts`, `engine/marketing-contracts.ts`,
`engine/input-market.ts`, `engine/elevator.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`,
`engine/logistics*.ts`, `engine/safety*.ts`, `engine/waste-system.ts`, `engine/info-network.ts`,
`engine/transaction-friction.ts`, `engine/specialty-contracts.ts`, `engine/ancillary-income.ts`,
`tools/registry/markets*.ts`, `tools/registry/inputs.ts`, `tools/registry/storage.ts`, `tools/registry/logistics*.ts`.
Tests owned: `*market*`, `*hauling*`, `*delivery*`, `*queue*` (market), `*elevator*`, `*dry*`, `*stor*` (storage),
`*binprep*`, `*shrink*`, `*grain*`, `*input*`, `*supplier*`, `*safety*`, `*waste*`, `*ancillar*`, `*information*`,
`*friction*`, `*transaction*`, `*contract*`, `*specialty*`, `*standing*` (market), `*slot*`.

## Already wired (do not re-do)

Dryer caps + `enter_bin` + grain `move`, prep-gated night-shrink decay + `SILO_HEATING` notice, elevator disposition +
queues + ranked alternatives, spot/forward settlement + deferred pay, input stock-outs + `deliverDueInputOrders`,
COD-required branch + ETA notices, safety haul/CDL gate + spray gate (23's hunk), waste nightly tick + complaint hook,
rumour seeding, friction fees in owned sell/buy invokes, seller-shortfall default + appeal, buyer-side default,
ancillary caps + dominance + offers + licence, custom-work P&L pickup.

## Tasks

### A. Slot throughput + buyer depth (M7-06/18 remainder — appeal mirror exists 2026-11-13)
Buyer-side default + appeal mirror wired (`appeal_contract_default`, buyer relationship restore). Remaining: elevator
hours/queue model pausing combines (verify `pauseCombines` consumption); contract capacity/quality specs; regional
bids/basis, buyer-specific premiums, throughput/queues/hauling for remaining channels; collection-delay path. Size M.

### B. Input-price correlation + supplier depth (M7-05/08 remainder)
Correlated input/output price moves, macro index coupling (data tables exist — wire the coupling); order-level stockouts
beyond caps, revised-ETA full path, tool error wiring for remaining suppliers. Size M.

### C. Programme depth (M7-17/23 remainder — mechanics; rates are Lane A)
Catalogue documents per programme, ranking/tie-breaking, standing integration, per-programme tool handlers; CRP
planting/insurance/rent interaction effects. Size L.

### D. Safety + waste depth (M7-20/33 remainder)
Incident plumbing (record → tool surfacing), safety inspection scheduling (lottery prices compliance violations; safety
needs its own schedule), road/width closures by design (helper-only today — decide: wire or record wont-wire);
waste inspection sampling, pollution-rider liability wiring, regulation-catalogue linkage. Size M.

### E. Specialty + IP depth (M7-29 remainder — docs/slots/restocking wired 2026-11-13)
Contract doc rows + terms text surfaced in offers; processor slot reservation/consumption on settle wired;
seed-order deposit/restocking wired. Remaining: refuge checks. Planting-side `plantingBlocked` enforcement is done (23). Size S.

### F. Storage/silo depth (M7-07/37 remainder — math is wired, events not)
`silo_heating` EVENT emission (notice exists; catalog + roll rule in `events.ts` — propose the event row, 26 reviews
determinism impact); open-air calibration (Lane A numbers); overflow/hauling integration completion. Size S–M.

### G. Transaction follow-ups
Lien-lock mechanism (memo only today — design the lock or record wont-wire with rationale); delivery-lag inventory
effects; inspection-defect reveals. Size S–M.

### H. Sale-side lien guards (needs from chunk 24 — filed 2026-11-12, not edited through)
24 owns the guard helper (`lienSaleGuard` in lender.ts) and the policy; this chunk owns the sale tools. Add the
one-block guard in: `tools/registry/machinery.ts` `sell_machine` (after the MACHINE_IN_USE check) and
`tools/registry-livestock-sales.ts` `sellLivestockProduct` (after the inventory-availability check) —
`if (!lien.allowed) return { state, code: 'SALE_REQUIRES_LIEN_RELEASE', ... }`. Optional: same block in
`settle_machine_auction` if auction settlement should be covered. Nothing pledges collateral today so the guard
never fires — wire now, pledges come via 24-D. Size S.

## Duplicate log (decided — do not reopen)
- `haulLoads` NOT wired (deprecated note points at wired `truckLoadsForBushels`). Leave; do not wire.
- `storageDecayBu` (drying.ts) wraps storage-logistics canonical. Leave.
- Decay family: outdoor/staged → open-air; wet-bin → silo path; stored → flat rate. No new decay calls.
- VPD/humidity: 21 owns the RH schema change; aeration tick waits on it (caller-supplied temp/RH action exists).
- `transactionRoundTripLossCents` dup: 23 canonicalizes; your call sites use friction.ts's (done).

## Acceptance
Owned tests green; `tests/golden` green; exact-cent tests updated intentionally where friction/dockage changed them
(list files in your session report).
