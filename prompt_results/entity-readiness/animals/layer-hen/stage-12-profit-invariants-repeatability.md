# Stage 12 — Profit, invariants and repeatability

Verdict: works at source level; economic viability unproven. Evidence: source-verified.

Settlement loop: `buyLivestock` debits cash → Night `advanceHerdForTick`/`advanceHerdDetail` accrue eggs, cull readiness and manure → `collect_eggs`/`sell_product`/`send_to_processing` post receivables via `postLedgerEntry` → `scoreFarmRun` (`engine/scoring.ts:968`) computes NAV including livestock assets/liabilities → `assertStateInvariants` (`facade.ts:185,245,307`, `effects.ts:115`) checks cash/ledger/inventory after each tick. `buildObservation` exposes the resulting state.

Repeatability: photoperiod/molt/lifecycle memory lives in `herd.poultryCycle` and age fields; a second cycle can be started through the same `manage_poultry` seam. Guard paths (over-cap, withdrawal sale, HPAI zone) fail non-destructively with specific codes. No fixed-seed 365-day run was re-probed and `docs/reference/scripted-year-baseline.json` reports unprofitable scripted years, so flock profitability is explicitly **not** claimed.
