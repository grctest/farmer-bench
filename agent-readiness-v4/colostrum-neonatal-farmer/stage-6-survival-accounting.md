# Stage 6 — Survival accounting (v4, seed 1)

**Fix landed (CN-01/CN-02 neonate part, CN-12).** Neonate mortality is now a first-class term: `livestock-tick.ts:945-949,1034` and `livestock-reserves.ts#dailyMortality:188-246` (with `neonatalCover`/`newbornShare`). Assisted births seed a colostrum reserve (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:759-776`) and dystocia calf loss passes 0 reserve plus a `death` movement (`livestock-tick.ts:1198-1214`), closing CN-03 and CN-12. `HerdColostrumState` (`src/farmbench/engine/state/herd-care-state.ts:60-61`) and the livestock invariant (`invariants-livestock.ts:76-93`) validate the new counters.

**Residual still-open (CN-02).** There is still no `weanedHead`/`calvesWeaned` field or weaning-day transition; births add generic `head` (`livestock-breeding.ts`), so "surviving saleable head" cannot be attributed to neonatal care. No weaned-head product or NAV line exists.

**Agent impact.** Survival now responds to colostrum, which makes the persona's core discipline meaningful; the accounting needed to *price* surviving weaners remains absent. Source-verified, runtime not re-probed.
