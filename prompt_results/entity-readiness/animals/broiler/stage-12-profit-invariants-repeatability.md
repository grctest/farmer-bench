# Stage 12 — Profit, invariants and repeatability

Verdict: works at source level; economic viability unproven. Evidence: source-verified.

Loop: `buyLivestock` debits 400¢/head → Night ration/heat/growth accrue live weight and manure without cash → `sell_product`/`send_to_processing` posts a single graded receipt via `postLedgerEntry` → `scoreFarmRun:968` includes the herd and receivable in NAV → `assertStateInvariants` (`facade.ts:185,245,307`) checks each tick. `buildObservation` exposes herd status, withdrawal, heat windows, due chores and dailyOutput (flat zero for broilers — B-F1).

Repeatability: `manage_poultry` set_eggs/place and the Night hatchery drivers are reusable for a second batch; ration phase and FCR state persist in herd seams. Guard paths (out-of-range batch, wrong-phase ration, HPAI, withdrawal) fail with specific codes and no state mutation. No fixed-seed 365-day run was re-probed; batch profitability is not claimed.
