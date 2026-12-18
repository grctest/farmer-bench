# Stage 7 — Profit

**Verdict: Not verifiable (technical support partially functional).**

The mechanics that determine profit are live: collect books a ledger-neutral inventory
lot, sale settles cash/receivables once, Night full dump posts a real loss, paid
cooler/mastitis/diagnostic actions post their costs, and scoring includes inventory,
cash, herd value and liabilities in both holding and forced-liquidation NAV. No
milk-quality-specific fixed-seed margin exists, and the catalog/calibrated price
conflict makes any dairy margin measured today ambiguous.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `get_nav_breakdown` (`observability.ts` order 6.6), `get_observation` cash-flow slice, `get_herd_status`/`manage_dairy get_dairy_status` cost readouts | source-verified |
| Reachable | Pass | read tools phase `'*'`; NAV and ledger readers need no extra domain | source-verified |
| Executed | Pass (code) | `postLedgerEntry` (`ledger.ts:150-189`) rejects unbalanced postings; collect (`registry-livestock.ts:1792-1799`), sale (`registry-livestock-sales.ts:1301-1360`), Night dump (`livestock-tick.ts:639-650`), paid care/diagnostic (`herd-health-programme.ts:362-400`) all post balanced entries | source-verified |
| Effective | Partial | `scoreFarmRun`/`computeNav`/`forcedLiquidationNav` (`scoring.ts`) read ledger balances; herd value rescales by head/health/condition (`zone-observability.ts#livestockNavValueCents`); inventory milk lots carry `valueCents` at catalog value, not the settled multiplier (`registry-livestock.ts:1772-1783`) | source-verified |
| Observable / recoverable | Partial | `get_nav_breakdown` publishes bucket bases; cash-flow runway and payable wall in observation; but no pre-sale milk quote or quality write-down is published in observation | source-verified |
| Settled / durable | Pass (code) | balanced ledger, `assertLedgerBalanced`, cash/ledger invariant, safe-integer sweeps, unique ids (`invariants.ts`, `invariants-livestock.ts`); cash re-derived from posted ledger after fees | source-verified |
| Repeatable / economical | Not verifiable | no persona run; committed mixed reference unprofitable on seeds 1-3; price conflict | committed-artifact / source-verified |

## Full trace

1. **Strategy comparison (source-level expectation, not executed)**:
   - *Premium*: fat/protein above reference and SCC ≤100k ⇒ component ≥1 and SCC
     +40c/cwt, net >1, cash up.
   - *High-SCC*: >400k is hard-blocked (not just discounted); 350-400k pays −75c/cwt
     only; ≥750k rejected. The intended 400-750k ladder is unreachable.
   - *Warm tank*: >4 °C hard-blocks sale; 4-9 °C graded dump/spoilage haircuts never
     execute on a sale; ≥9 °C Night dump posts a calibrated-base loss.
   - *Withdrawn*: collect and sale both refuse; diagnostic/mastitis treatment posts a
     withdrawal of `milkDiscardMaxHours/24×4` ticks.
   - *Missed milking*: `missedMilkingFactor` cuts yield 15%/session and raises mastitis
     risk; a later double session cannot recover it.
2. **Cash/NAV**: collect debits `inventory`, credits `livestock_sales`; sale debits
   `cash`/credits `inventory` plus margin; dump debits `losses`, credits
   `livestock_sales`; paid cool/service/diagnostic debit `utilities`/`veterinary`,
   credit `cash`.
3. **Scoring**: `scoreFarmRun` scores opening vs terminal on the policy basis, always
   returns holding and forced-liquidation marks; `computeDetailedNav` and
   `assertNavBreakdownReconciles` keep parts summing to the whole
   (`lat.md/scoring.md#NAV and outcomes`).
4. **Invariants**: `assertStateInvariants` runs at Night close and on snapshot reads;
   ledger cash equals `finance.cashCents`, all id collections unique, safe-integer
   sweeps positive.
5. **Evidence**: `docs/reference/scripted-year-baseline.json` records three fixed-seed
   365-day attempts, all unprofitable (committed artifact); `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`.

## Findings and leads

- **Economic uncertainty (MF-01)**: the 42 c/lb catalog settlement base versus the
  1,850 c/cwt calibrated Class III base changes milk revenue by ~2.27× before any
  multiplier, so no dairy profit claim can be trusted until one authority owns the
  price.
- **Economic uncertainty (MF-03)**: the 1.25 processor ceiling is published in
  `milkOutletBlock` but not applied at settlement, so a component/SCC/skill stack can
  pay above the advertised maximum.
- **Not established**: no premium-vs-high-SCC-vs-warm-tank margin was computed for a
  365-day run; the persona could be technically live and still unprofitable.
- **Committed-artifact**: mixed scripted reference is unprofitable on all published
  seeds; seed 1 is not evidence of profitability (`lat.md/validity-evidence.md#Baselines`).

## Not verified

No full-season run, NAV measurement or strategy comparison was executed
(`not re-probed`). Technical support and economic viability are reported separately;
neither generic reference profitability nor one seed establishes persona profitability.
