# Stage 03 — Flat revenue and settlement — biogas digester

Gate classification: **Pass at engine layer; Partial at tool reporting (F-13)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: flat 1,000,000¢ annual payment | `diversified-enterprises.ts#settleBiogasRevenue:987-1006` |
| source-verified: once per year via `lastSettledYearIndex` | `diversified-enterprises.ts:975-986` |
| source-verified: duplicate → registered `ALREADY_SETTLED` | `diversified-enterprises.ts:984-986`, `tool-codes.ts` |
| source-verified: no caller amount argument | `diversification.ts#settle_biogas_revenue:270-328` |
| source-verified: tool adds a coproduct cost-basis posting and nets reported revenue | `diversification.ts:284-325` (F-13) |
| committed-artifact: once-per-year capital asset | `lat.md/enterprise-economics.md#Diversified enterprises:47` |

## Full implementation trace

Public tool/action: `settle_biogas_revenue` (markets, M/A/E, order 134).
Schema/registration: one entry; generated closed schema with no price/amount argument; uniqueness asserted.
Availability: M/A/E in all states; with no digester returns `PRECONDITION_FAILED` + `build_digester` hint; duplicate returns `ALREADY_SETTLED`.
Handler → engine mutation: calls `settleBiogasRevenue(state, clock)` with no caller economics; on success sums digestate inventory value before/after and posts an `other_income` debit / `utilities` credit for the delta, then reports netted revenue.
Engine mutation: refuses when no digester or already settled this year; computes `digestateKg = max(1, head × 10)` and `digestateValueCents = kg × 2`; posts flat cash (`cash` debit/`other_income` credit) and inventory debit (`inventory`/`other_income`); mints one lot `DIGESTATE-<digesterId>-<year>`; stamps `lastSettledYearIndex`.
Scheduler/Night: no automatic settlement; the agent must call the tool before the year boundary; no deadline is published (F-09).
Observation/alert: status exposes `lastSettledYearIndex`; no due-day or amount hint in `buildObservation`.
Ledger/NAV/settlement: two balanced engine postings plus one tool posting; cash increases by 1,000,000¢ exactly once; inventory increases by the digestate basis.
Invariants: hub checks ledger/cash equality; digester year stamp is stored but not invariant-validated (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Flat annual cash is caller-proof and once-only. The tool's netting of the inventory basis into `revenueCents` is a reporting discrepancy (F-13), not a cash mint; no second payment is possible in the same year.
