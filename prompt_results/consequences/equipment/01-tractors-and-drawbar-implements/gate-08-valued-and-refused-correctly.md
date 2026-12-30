# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.** Sale, auction, lien, lease and in-use gates
all consume live condition/history; the only unverified branch is machine fuel
contamination (F-01, no public writer). Lot contamination is refused by the
shared fuel exit gate.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `get_machinery_status`, lender/collateral tools; `refuel` lot gate; `get_inventory`. |
| Registration / availability predicate | `sell_machine` refuses `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` (collateral under either `machineId` or `equipmentId`), `MACHINE_IN_USE` (bound order / herd), sprayer hygiene `PRECONDITION_FAILED`. Caller-supplied price labels are ignored and echoed in `ignoredArgs`. |
| Handler | `machineSaleQuoteCents` = `realisticResaleValueCents(machine, condition)`; `auctionSettlement` nets 3 % commission + 15 000 c transport; proceeds book cash, credit `equipment` capped by ledger balance, gain/loss to `other_income` / `equipment_disposal_loss`. |
| Engine mutation | `withRecomputedResale` keeps `resaleValueCents` in step with `condition` on every wear/cold/repair tick. |
| Scheduler / Night caller | `computeNav` sums `resaleValueCents`; `forcedLiquidationNav` applies the 0.75 haircut; lender collateral re-derives from the same value. |
| Persisted state | `resaleValueCents`, `condition`, `engineHours`, `leased`, `programsState.applications` liens, `hygieneState` (sprayer), `spill` records. |
| Observation / alert | `get_machinery_status` shows condition, hours and sale-adjacent fields; `get_inventory` shows lot grades/contamination; auction list returns reserve/settlement. |
| Recovery action | `repair_machine`, `clean_implement`, `contain/clean` spills, lien release, `cancel_work_order`, `terminate_lease`. |
| Buyer / disposal gate | See predicates above; auction reserve/buyer refusal uses the same quote. |
| Ledger / NAV settlement | Sale posts exactly once (reason + ledger); `computeNav` re-derives after the machine is removed from `state.machinery.machines`. |
| Exact symbols | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`, `#realisticResaleValueCents`, `#machineBookValueCents`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/tools/registry/machinery.ts#sell_machine`. |
| Evidence class | source-verified. |

## Anti-laundering checks (source-derived)

| Attempt | Result |
|---|---|
| Relabel price / condition in `sell_machine` args | Ignored; `ignoredArgs` echoes the refusal; quote is computed from persisted `condition`/`engineHours`. |
| Sell leased asset | `LEASED_MACHINE`; leased value is 0 on the books. |
| Sell liened / pledged asset | `SALE_REQUIRES_LIEN_RELEASE` (checked under both id spellings). |
| Sell while bound to an open order | `MACHINE_IN_USE` with `enablingTool: cancel_work_order`. |
| Sell a dirty sprayer or with an uncontained boom spill | `PRECONDITION_FAILED` (`manage_sprayer clean` / contain). |
| Donate / feed / custom hire a contaminated diesel lot | `fuelLotExitGate` blocks contaminated and grade-mismatched lots for sale/burn/collateral/hire/feed/insurance; collateral value 0. |
| Auction bypass with a self-set reserve | Reserve/relist validated against engine quote; settlement uses `auctionSettlement`. |
| Repair to 100 then pledge/sell | Sale quote consumes the post-repair condition but still applies the 0.25 used-machine haircut and hours-based age; “repair then sell” gains no NAV premium. |
| Ownership transfer to a family / second entity | No state seam transfers machine ownership; the only ownership path is `sell_machine`. |
