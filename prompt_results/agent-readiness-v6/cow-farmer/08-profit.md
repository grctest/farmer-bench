# Stage 8 — Profit (cow)

**Gate verdict: Not verifiable (economic).** No dairy-only or beef-only fixed-seed margin exists; a from-scratch beef breed→wean cycle is arithmetically impossible inside 365 days; dairy economics hinge on purchased lactation stage and parlor capital/lease terms that were not run.

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Ledger/NAV/invariants | Same shared plumbing as chicken stage 8: balanced `postLedgerEntry`, lot+herd NAV in `scoreFarmRun` (`scoring.ts:565-594`), per-tick `assertStateInvariants` incl. manure mass conservation (`invariants.ts:190-191`) | source-verified |
| Committed reference | Mixed scripted driver seeds 1–3: −23,045,970 / −27,508,202 / −16,597,981¢ (`docs/reference/scripted-year-baseline.json:14-44`) — **not** a cattle-only result | committed-artifact |
| Dairy horizon (source arithmetic) | Buy lactating cow @200,000¢ (40 max): Wood peak ~92 lb/d × 42¢/lb ≈ $38/d gross catalog vs feed 22 kg/d ≈ $9/d at catalog feed prices; dry-off due day 245. Buy open/bred cow: milk ramps from lactationDay 0 in tick abstraction, or calves ~day 283 then early lactation only. Parlor $90k/lease $2k-mo + tank $22k/$0.5k-mo dominate capital; NAV credits machinery resale basis (`withRecomputedResale` single writer) | source-verified (arithmetic, not a run) |
| Beef horizon (source arithmetic) | Breed→calve 283 d→wean 180 d = 463 d > 365 (COW-V6-04). Feedlot path fits: buy 380 kg @120,000¢, finish toward 650 kg, graded-carcass payout ~62% dressing × 210¢/lb × grade ≈ $1,866/head gross at market weight vs $1,200 + ~180 d feed — thin, grade/feed-dependent, unrun | source-verified (arithmetic) |
| Second cycle | Dairy replacement: calve→lactate→dry-off(245)→rebreed window is a >365 d biological cycle; in-horizon repeatability is via purchasing new lactating cows (COW-V6-05 pricing hole) not via own reproduction. Feedlot cycles repeat by purchase (subject to merged-herd semantics) | source-verified |

**Separate results:** technical Partially functional; economic **Not verifiable**. Historical COW-01 remains open (COW-V6-01).
