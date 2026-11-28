# Stage 12 — Profit, invariants and repeatability

Verdict: works at source level; economic viability unproven. Evidence: source-verified.

Loop: `buyLivestock` debits cash → Night `advanceHerdForTick`/`advanceHerdDetail` apply hay/mineral ration, water, pasture, gestation, calving and manure, with vet/routine fees posted by `postLedgerEntry` → calf/cull-cow sales post receivables through `livestockSaleGate`/`processorDeliveryAcceptance` → `scoreFarmRun:968` computes NAV → `assertStateInvariants` (`facade.ts:185,245,307`) validates cash/ledger/inventory each tick.

Repeatability: breeding/gestation state, calving interval, replacement rate 0.15 and genetics persist on the herd across the year boundary; guard paths (out-of-range herd, early breeding, missed colostrum, dystocia, open-cow cull, withdrawal sale) fail safely with specific codes. No fixed-seed 365-day run was re-probed and scripted years are unprofitable, so herd profitability is not claimed.
