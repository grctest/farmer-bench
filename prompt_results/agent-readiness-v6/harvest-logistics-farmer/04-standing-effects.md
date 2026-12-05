# Stage 4 — Standing effects

**Gate verdict: functional for the contractor-market path; absent for the `manage_harvest` crew path.** Contractor reputation moves on honoured, cancelled and expired bookings and feeds capacity allocation and price terms. The `manage_harvest` crew booking moves no standing.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public reads | `get_reputation` (`tools/registry/community.ts:406`), `get_community` (`community.ts:475`) | source-verified |
| Reputation writer | `adjustReputation` (`engine/reputation.ts:205`); contractor counterparty `COUNTERPARTY.contractor` (`reputation.ts:18`) | source-verified |
| Honoured (immediate) | +2 on the immediate `hire_contractor` path (`hire-contractor.ts:1129-1142`) | source-verified |
| Honoured (deferred) | +2 at Night settlement (`engine/coop-system.ts:1248-1275`) | source-verified |
| Cancelled/forfeited | −3 through `settleBookingForfeiture` (`coop-system.ts:603-635`), reached by `cancel_contractor_booking` (`machinery.ts:1983-1988`) and by expiry/window-miss/3-deferral (`coop-system.ts:991-1039`) | source-verified |
| Capacity/price consequence | `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts:499`) applied in `bookContractor` (`:381-400`) and quoted to the agent (`hire-contractor.ts:686-689`); neutral 50 unchanged, capped at physically free crew-days | source-verified |
| manage_harvest crew standing | None: `bookCustomCrew` posts only the ledger entry (`engine/harvest-logistics.ts:161-203`); no `adjustReputation` caller in the module | source-verified |
| Gate verdict | Functional (contractor path) / absent (harvest-logistics crew path) | source-verified |

## Notes

- The prompt's warning not to assume `bookCustomCrew` has contractor-market or Night semantics is confirmed: it has neither capacity checks nor settlement nor standing. Its one live interaction is the hand-harvest coverage gate described in stage 3.
