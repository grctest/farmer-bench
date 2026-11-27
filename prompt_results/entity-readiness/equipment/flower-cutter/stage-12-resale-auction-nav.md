# Stage 12 — Resale, auction and NAV (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `sell_machine` (`registry/machinery.ts:1495-1624`), auction list/settle/relist (`registry/machinery-auction.ts`), lien tools. |
| Schema | Closed keys with `machineId`; price/transport overrides ignored. |
| Engine | `resaleValueAtCondition` from stable basis (`machinery.ts:400-412`); `realisticResaleValueCents` with hours/age/haircut (`:477-492`); `auctionRealisedGrossCents` seeded `machinery.auction` (`:1560-1616`); `auctionSettlement` 3% + 15,000¢ (`:1427-1435`); relist fee already charged on failed reserve (per `lat.md/tool-catalog.md`). |
| Scheduler/Night | Synchronous tool settlement. |
| State/invariants | One machine id removed (`equipment-acquisition.ts:83-104`); balanced ledger (`ledger.ts:141-168`). |
| Observation/alert | Lien refusal names `release_lien`; sale result reports gross/fees/book/gain/loss. |
| Ledger/NAV | Cash/equipment/gain-loss legs; NAV sums machines separately (`scoring.ts:549-550`), so a kept cutter is an asset and a sold cutter appears as cash/proceeds, never both. |
| Symbols | `machinery.ts#resaleValueAtCondition/#auctionRealisedGrossCents/#auctionSettlement`; `scoring.ts#computeNav`. |

**Evidence matrix:** condition/hours-based pricing — source-verified; same truth across private/auction/relist — source-verified; one cash/inventory posting — source-verified; no double NAV count — source-verified (`scoring.ts:549-550` and id removal).

**Regressions:** positive — keeping the cutter adds its resale to NAV, selling converts once; negative — a pledged cutter is refused until lien release with no cash movement.
