# Stage 12 — Profit, invariants and repeatability

Verdict: works at source level; economic viability unproven. Evidence: source-verified.

Loop: `buyLivestock` debits 120,000¢/head and binds a facility → Night grain/hay ration, water, heat intake, phase gain and manure accrue weight without cash → `sell_product`/`send_to_processing` posts one graded-carcass receipt via `postLedgerEntry` → `scoreFarmRun:968` includes the pen and receivable in NAV → `assertStateInvariants` (`facade.ts:185,245,307`) validates each tick. `buildObservation` exposes herd status, withdrawal, heat windows, due chores and grade-relevant condition.

Repeatability: phase sequence, gain-penalty state, alias resolution and grade memory persist on the herd across the year boundary; guard paths (over-capacity, broken phase sequence, grass-only grade hit, withdrawal sale) fail safely with specific codes. No fixed-seed 365-day run was re-probed; pen profitability is not claimed.
