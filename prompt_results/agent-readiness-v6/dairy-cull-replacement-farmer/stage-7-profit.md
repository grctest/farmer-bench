# Stage 7 — Profit

**Gate verdict: Not verifiable.** Source derives the unit economics of the buy–cull–replace loop and proves the settlement rails post balanced cash/NAV, but it cannot prove that a disciplined 365-day dairy-cull-replacement season ends profitable. No fixed-seed persona run was re-probed (operator did not authorize a dispatcher probe), and no committed artifact is a run of this persona.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Purchase cost = catalog price × head + starter feed at nominal value; cash gate | source-verified | `registry-livestock-sales.ts:1990-2036` |
| Cull receipt = state-derived per-head value × head × transport payout multiplier; caller prices ignored | source-verified | `animal-care.ts:1054-1086` |
| `manage_livestock action:sell` quote / processor / auction apply class, lateness, welfare, fees, spread, finite slots | source-verified | `cullQuoteForHerd` (2587), `registry-livestock-depth.ts:269/512`, `livestock-processing.ts#cullSettlementCents` (590), `#auctionFeeSchedule` (541) |
| Dry/off and lactation curve bound milk revenue | source-verified | `dairy-operations.ts#dailyMilkKg` (153), `#lactationCurveFraction`, `#shouldDryOff` (1109), `#milkSccDiscountFactor` |
| Removed head/value conserved across every outlet | source-verified | `engine/livestock-value.ts#removeHeadAndValue` (140), `weanedHerdNavCents`, `processedLotProvenance` |
| Balanced ledger postings; `finance.cashCents` derived from journal | source-verified | `engine/ledger.ts#postLedgerEntry` / `#accountBalanceCents`; handlers re-derive cash after each posting |
| NAV includes live herd value, inventory, receivables; both bases always returned | source-verified | `engine/scoring.ts#scoreFarmRun` / `#computeNav` / `#forcedLiquidationNav`; `zone-observability.ts#livestockNavValueCents` |
| Invariants survive tick/phase/year boundary | source-verified | `assertStateInvariants` on night close/snapshot reads; `assertLivestock`, `assertLedgerBalanced` |
| Committed lens counterfactuals use seed 3 and are dated | committed-artifact | `docs/reference/scripted-year-baseline.json` (120 lenses; `scoring.md#NAV and counterfactual evidence`); **not** a dairy-cull persona run |
| Published reference profitability does not establish this persona | source-verified | `scoring.md`: all three reference attempts `profitable:false` on seed 3 (fallback `['2','3','1']`); `CHANGELOG` notes seed 1 unprofitable |
| No runtime probe | source-verified | operator did not authorize fixed-seed dispatcher probe; this audit executed no `bun test`, no model provider |

## Complete trace / comparison of disciplined vs. undisciplined turnover (source-derived)

- **Disciplined:** quote with `get_cull_quote`/`get_observation.culls` → `manage_livestock action:sell` or `cull_livestock` after standstill/certificate clear → `buy_livestock` within caps/cash → observe 6-day arrival standstill → resume milking through Night dairy tick. Each step posts a balanced ledger entry and stamps movement/genetics records.
- **Overholding:** `cullClassForHerd` advances `monthsLate` with age/health (e.g. layer `age>=400` → `spent_hen`, monthsLate `floor((age-400)/60)`); `cullPriceCurve` multiplies by `1-min(0.5, late*0.05)`, so late culls realize less per head. `shouldDryOff` closes lactation at the published day; a dry cow earns no milk premium (`dairyReplacementValuation` returns zero premium at day 0 or ≥305).
- **Overpaying:** a caller's `lactating`/`lactationDay` is stripped for a first herd and echoed as `ignoredArgs` on restock (`registry-livestock.ts:3499-3508`, `registry-livestock-sales.ts:2074-2082`); the premium comes from persisted state, so a caller cannot mint value by claiming a fresh milking cow. `priceCentsPerHead`/`priceCentsPerKg` at cull are ignored (`animal-care.ts:1057-1066`).
- **Gate-blocked:** standstill/quarantine/withdrawal/deadstock/certificate each refuse before any head or cash moves; the one broken recovery hint is F2.

## What source-only analysis can and cannot prove

- **Can prove:** unit-level monotonicities (late culls pay less, caller prices cannot raise a quote, caps/cash gate purchases, ledger stays balanced, removal conserves value).
- **Cannot prove:** that any fixed-seed 365-day path reaches a positive NAV for this persona, that a second cycle repeats profitably, or that a dispatcher path succeeds end-to-end. Those require a runtime probe, which was not authorized; runtime behavior is **not re-probed**.

**Open finding from this stage:** none new. F1/F2/F3/F4/F5/F6 all affect economics indirectly; see `findings-and-fixes.md`.
