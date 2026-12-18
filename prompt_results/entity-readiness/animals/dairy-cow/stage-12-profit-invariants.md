# Stage 12 - Profit, invariants and repeatability

**Verdict: not verifiable.** No fixed-seed 365-day run was executed (no runtime probe was authorized in this environment), so no profitability, second-lactation or year-boundary claim is made.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Fixed-seed 365-day reconciliation | yes | Not run. The engine supports it (`createRun`/`endPhase`, seed-addressed streams), and the docs record a reference year on seed 3. | none | not verified |
| Purchases/facilities/TMR/water/labour/treatments/genetics/calf/manure vs graded milk + calves + culls + manure | yes | Both sides exist at source (stage docs 1-11); no run reconciles them. | source-verified pieces only | not verified |
| Second lactation with dry period and day-245 dry-off | durable across ticks/year | `advanceHerdGestation` resets lactation at calving and re-pins dry cows at day 245; no run proves a second lactation inside 365 days. | source shape only | not verified |
| Guard paths fail safely | over-cap purchase, missing TMR, hot tank, mastitis/withdrawal/HPAI sale, dead-cow sale | Every named guard exists at source: `HOUSING_CAP_EXCEEDED`, `RATION_INCOMPLETE`, `COOLER_FAILURE`, `WITHDRAWAL_BLOCKED`, `MILK_HOLD`, `DEADSTOCK_NOT_SALEABLE`, `SCC_DUMPED`. None was executed here. | source-verified | not verified at runtime |
| Invariants survive the next tick | yes | `assertStateInvariants` runs at Night close and on snapshot reads; dairy fields are bounded (`invariants-livestock.ts`); manure mass conservation, balanced ledger and unique ids are checked. | source-verified | met at source |
| Score includes dairy assets/liabilities | yes | NAV prices livestock by head/health/condition (`livestockNavValueCents`), inventory, structures, receivables and obligations; milk lots are inventory. | source-verified | met at source |

## Source arithmetic (persona: seed 3, realism_v1, canonical opening, 365 days)

- Capital: 6 cows x 200,000¢ = 1,200,000¢; milking parlor 9,000,000¢; bulk tank 2,200,000¢ => ~12,400,000¢ before feed, housing and labour.
- Milk at the calibrated peak: 92.5 lb/head/day x 42¢/lb = 3,885¢/head/day gross at the catalog price; at the calibrated Class III midpoint (~18.5¢/lb) it is ~1,711¢/head/day.
- Feed at nominal value: 22 kg x 30¢ = 660¢/head/day (actual purchased TMR component prices differ).
- 305-day Wood total at the calibrated peak: ~23,453 lb (computed), vs the published RHA band 24,500-26,500 lb.
- Tank: 2,000 L holds ~4,540 lb; at 40 cows x ~92.5 lb/day the tank fills in ~1.2 days, so collection cadence and tank space bind before the sale gate.
- The milk price is the largest open economic uncertainty: the catalog 42¢/lb is ~2.2x the calibrated Class III (D-F3), so any profitability conclusion from source alone would be unreliable in either direction.

## Trace

- Run loop: `src/farmbench/engine/facade.ts#createRun` -> `#endPhase` -> `src/farmbench/engine/tick.ts#runTick`; scoring `src/farmbench/engine/scoring.ts#scoreFarmRun`; persistence `src/farmbench/persistence/run-store.ts#openRunStore`.
- Invariants: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` with the livestock delegate.
- Ledger: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`.

## Notes / limits

- Technical support is reported separately from economic viability. The technical answer is "many paths exist but several authorities disagree"; the economic answer is "not established".
- No golden, reference or test artifact was run or regenerated.
