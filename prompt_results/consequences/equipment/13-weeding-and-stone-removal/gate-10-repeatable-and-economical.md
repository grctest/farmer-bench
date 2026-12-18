# Gate 10 - Repeatable and economical

Whether a second season reaches a terminal state without harness faults and
whether guard paths fail safely, with support cost separate from economic
viability.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order`/`activate_work_order`/`sell_machine`/`buy_machine`/`lease_machine` across two seasons; `get_nav_breakdown`. |
| Registration/availability predicate | Persistent machinery domain; implements persist in `machinery.machines`. |
| Handler | `scheduler.ts`; `machinery.ts#machineryToolEntries`; `machinery-auction.ts#auctionToolEntries`. |
| Engine mutation | No year-boundary reset of implements, seedbank, stone, compaction, debt or history; wear and cold exposure continue; auction quotes age. |
| Scheduler/Night caller | Same canonical system set every phase/year (`tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`). |
| Persisted state | Machinery records, field state, ledger, obligations, history. |
| Observation/alert | Year-stamped notices; machinery status; NAV breakdown. |
| Recovery action | Buy/lease/repair/sell paths remain; `repossessExpiredLeases` removes expired leases. |
| Buyer/disposal gate | `sell_machine`/auction refuse leased, liened and in-use units; `auctionSettlement` nets 3% commission + 15,000c transport; a failed reserve leaves cash untouched. |
| Ledger/NAV settlement | `scoreFarmRun` returns both holding and forced bases; no second-season run was executed. |
| Exact source symbol | `src/farmbench/engine/machinery.ts#auctionSettlement`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`. |
| Evidence class | source-verified |

**Verdict: PARTIAL / NOT VERIFIABLE at runtime.**

Technical repeatability (source-derived):

- No code path resets implements, seedbank, stone, compaction, wear or debt at
  the year boundary; `CANONICAL_SYSTEM_ORDER` is the same set every year, and
  `assertSameSystemSet` would throw on a divergent set rather than silently
  degrade.
- Guard paths fail safely: missing catalog -> neutral legacy verdict;
  unowned implement -> `UNKNOWN_MACHINE`/`IMPLEMENT_INCOMPATIBLE`; leased ->
  `LEASED_MACHINE`; in-use -> `MACHINE_IN_USE`; liened ->
  `SALE_REQUIRES_LIEN_RELEASE`; grounded -> `MACHINE_OUT_OF_SERVICE`.
- Not verifiable: a 730-day or second-season run was not executed, so terminal
  state and harness-fault absence are not measured.

Economics (source-derived, per acre unless noted):

- Weed ladder: weeder 800c + 0.4 h/ac, hoe 1,400c + 0.6 h/ac, herbicide
  2,800c + 0.1 h/ac. Mechanical weeding is the cheaper cash route, but it needs
  400,000-900,000c of implement plus a 75 hp tractor.
- Stone picker: 1,500,000c new, 787,500c used, 33,750c/month lease. Because
  `stone_pick` is not implement-gated (F-13-04), the current engine lets the
  agent skip that capital entirely, which makes the intended economics
  unenforceable.
- Repair quote is on the current resale basis; `repairNetNavCents` is normally
  negative, so repair is a cost, not a NAV pump.
- Automatic winter lay-up costs 8,500c per machine per protected winter.
- No custom-hire service exists for weed or stone removal, so chemical
  treatment is the only priced alternative.

Economic viability of a second season is therefore not established; support
(implement acquisition, repair, lay-up, treatment) is priced separately from
whether the enterprise profits.
