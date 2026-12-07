# Stage 7: Profit and repeatability

Reconcile capital, stocking, care, harvest and sale; include pond and fish in NAV; restock and run a second cycle.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | posting paths plus `scoreFarmRun`/`computeDetailedNav` at season end. |
| Schema | reporting. |
| Registration/availability | scoring is a reporting pass. |
| Handler | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`; `state/nav.ts#detailedNavSync`. |
| Engine mutation | none at scoring. |
| Scheduler/Night caller | season attempt. |
| Persisted state/invariants | ledger, inventory, structures. |
| Observation/alert | terminal NAV readout. |
| Ledger/NAV | holding and forced bases. |
| Source symbol | `src/farmbench/engine/scoring.ts#computeDetailedNav`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: reporting.
2. Registration: n/a.
3. Availability: n/a.
4. Handler: scores persisted state.
5. Engine mutation: none.
6. Night: costs settled.
7. Invariants: validated at terminal.
8. Observation: NAV fields include structures and inventory.
9. Ledger: postings once per action.
10. Evidence: source-verified.

Price is provisional: `FISH_CENTS_PER_LB=500` (`animal-enterprises.ts:64`) is exposed through `get_fish_pond_status` and consumed by `sellFish`; no catalog fish buyer lane exists.

## Verdict

Technical support: source-complete for one bounded cycle; a second cycle is structurally possible (pond persists, restocking allowed after harvest). Economic viability: **not established** - no fixed-seed 365-day run was executed and the price is provisional.
