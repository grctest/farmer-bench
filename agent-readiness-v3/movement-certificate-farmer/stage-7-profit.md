# Stage 7 — Profit

**Intended behavior.** `lat.md/scoring#NAV and outcomes` says NAV is the single source of truth and scoring reads both holding and forced-liquidation bases; `lat.md/compliance-trade#Chain audit and verification` frames compliance as a real cost and a real failure mode. For this persona, a documented mover should earn a measurable return — a clean movement ledger and unblocked sales should beat a farmer who skips paperwork and loses sales to standstills — over a fixed-seed 365-day season.

**What works now.**

- Sales and culls settle real cash through the ledger: seed-1 culls posted 49,292 cents and 254 cents and reduced head counts; `send_to_processing` books a carcass/cull receivable collected later (tool description at `src/farmbench/tools/registry/markets.ts`).
- Movement certificates do not cost cash to issue — `movementFollowup` posts no charge, so a high-volume documentation strategy is not directly penalized.
- The published reference result is reproducible evidence: `docs/reference/scripted-year-baseline.json` records 365-day outcomes for seeds 1-3; `scripts/check-reference-year.ts` recomputes opening/terminal NAVs and profit against a fresh dispatcher run (per `lat.md/validity-evidence#Baselines`).

**What is broken or missing now.**

- **There is no profitability floor and no clean-movement payoff.** Seed 1 finishes 365 days at **-5,634,594 cents** (opening NAV 26,586,000 -> terminal 20,951,406); seeds 2 and 3 are -5,100,325 and -4,928,778. `lat.md/agent-readiness#Final remediation pass` explicitly lists fixed-cost/yield calibration and profitability floors as external-data items that remain open.
- No sale path pays a documented-movement premium and no NAV bucket credits a clean ledger. `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) and `computeDetailedNav` (`src/farmbench/engine/scoring.ts`) have no certificate or movement-history input. A farmer who logs nothing realizes the same crop/livestock cash as one who logs every move, because MVC-1 leaves the certificate out of settlement and MVC-2/MVC-5 leave the standstill gates bypassable.
- Because the standstill is bypassable on three exits (Stage 6) and there is no verification penalty for missing records (Stage 5), "punish gaps through blocked sales" does not happen. The log is operationally cosmetic: it changes `get_livestock_movements` output and a chain-audit row, but not profit.
- `DEPOPULATION_INDEMNITY_RATE = 0.5` (`src/farmbench/engine/livestock-reportable.ts:32`) is bypassable via caller `indemnityRate` (MVC-5), so the one standstill-linked cash lever is gameable rather than a calibrated constraint.

**Exact fixes.**

1. Add a priced compliance signal: pay a small per-head or per-sale premium when the settling herd has a current valid movement certificate, and apply a `MISSING_MOVEMENT_RECORD` fine/block when it does not (ties MVC-1 and Stage 5 to cash).
2. Calibrate fixed costs and livestock/crop yields so a well-run documented season can clear a positive profitability floor for seeds 1-3; this needs external economic data and a product decision, not an arbitrary constant (as `lat.md/agent-readiness#Final remediation pass` states).
3. Publish a movement-persona 365-day reference once MVC-1/2/4/5 are closed, so the benchmark can actually measure whether paperwork pays.
4. Remove the caller `indemnityRate` override (MVC-5) so standstill economics are state-derived and not mintable.
