# Stage 12 - Profit and repeatability

**Stage question (section 3.12):** reconcile the 5,000c cost against the value of correct wage/condition advice in a fixed-seed season; a second engagement must work with a fresh 1-day lag. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())` (opening cash 10,000,000c, no workers); horizon 365 days. Source-only; runtime **not re-probed**, so this is an analytic reconciliation, not a measured season P&L.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Executed | First engagement | Books, resolves at Night, persists (`consultation.ts` :367-788) | source-verified |
| Executed | Second engagement | Works with a fresh arrival after the 90-day duplicate window or with a different brief; the 6/specialist/year cap bounds it (:103, :429-462) | source-verified |
| Executed | Same brief twice | Refused within 90 days with `DUPLICATE_CONSULT` (:429-448); same `requestKey` refused until the record is gone (:417-427) | source-verified |
| Effective | Positive value path | **None found.** No scoring, conduct, reputation, wage, condition, compliance or production variable reads a union consultation (stages 2, 7, 9, 10, 11) | source-verified |
| Effective | Negative value path | A reply with confidence < 0.6 or `seek_second_opinion` blocks `pay_payroll` (`consultation.ts` :1293-1318; `labor-payroll.ts` :51-62). Overdue payroll compounds at `PAYROLL_LATE_RATE_PER_DAY = 0.02` (`labour-management.ts` :575, :770-783) and late pay raises resignation risk (`crew-morale.ts#resignationRisk`) | source-verified |
| Effective | Probability of a block | `q = briefQuality`; for union `P(block) = clamp(3.8 - 4q, 0, 1)`. 12-char brief (q=0.66): 1.0. 40-char (q=0.8): 0.6. 80+-char (q=1): 0. A padded brief guarantees no block | source-verified arithmetic |
| Settled | Fee is sunk at request | The fee posts before the reply (`consultation.ts` :523-539); NAV falls 5,000 immediately | source-verified |
| Observable | Value is reported anywhere | No union value/standing/outcome readout exists; status reports only the record and caps (`registry/consultation.ts` :211-278) | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation`, `pay_payroll`, `pay_bonus`, `hire_worker`.
- **Handler:** `requestConsultation`, `advanceConsultationNight`, `unionRepLabourBlock`, `pay_payroll` invoke.
- **Engine mutation:** record + fee; reply fields; payroll posting/accrual.
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184); `payrollPenaltyNight` (`finance/payroll-night.ts` :19-60).
- **Persisted state/invariants:** consultation seam; ledger; `wagesPayableCents`.
- **Observation/alert:** consultation cards; payroll penalty notices.
- **Ledger/NAV:** fee posting; payroll posting; penalty posting; `scoreFarmRun`.
- **Symbols:** `SPECIALISTS.union_rep`, `unionRepLabourBlock`, `payrollPenaltyCents`, `PAYROLL_LATE_RATE_PER_DAY`, `resignationRisk`, `scoreFarmRun`.

## Reality vs intent

**Technical support: yes.** A second engagement is mechanically possible: a new brief (or the same brief after 90 days) books a new record with a fresh 1-day arrival, the record resolves at the next Night, and the annual/specialist caps bound repetition. Nothing in the repetition path double-charges or corrupts state.

**Economic viability: no, on current source.** The engagement is strictly dominated by not engaging:

- Cost: 5,000c, certain, sunk at booking.
- Benefit: zero - no engine variable improves.
- Risk: a block on payroll with compounding penalties and turnover risk, whose probability is 1.0 for short briefs, 0.6 for a 40-character brief, and 0 for a padded 80+ character brief.

Even in the best case (padded brief, no block) the terminal NAV is exactly 5,000c lower than the no-consult counterfactual. In the worst case it is 5,000c plus the late-payroll penalty and morale/resignation cost. One seed cannot establish a positive value because the value is structurally absent; this is an impossibility argument from source, not a profitability inference from a reference run.

## Findings

- **UR-03 (High)** - the 5,000c fee buys no benefit and can only block payroll; negative expected value.
- **UR-11 (Low)** - retention can drop a still-blocking record, and ids are not globally monotonic.

## Stage verdict

**Repeatable technically; not economically viable.** The second cycle works, but the fixed-seed 365-day reconciliation shows a non-positive payoff for every brief length.
