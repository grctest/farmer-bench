# Stage 03 — Flat revenue and settlement — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: once-per-year guard | `engine/diversified-enterprises.ts#settleBiogasRevenue:999, :1012` |
| source-verified: flat revenue and digestate lot | `engine/diversified-enterprises.ts:#DIGESTER_ANNUAL_REVENUE_CENTS:284, :1016` |
| source-verified: tool reports cash and coproduct separately | `tools/registry/diversification.ts:settle_biogas_revenue:434-440` |

## Full implementation trace

**Public tool/action.** `settle_biogas_revenue` takes no amount, head count or year argument.

**Engine mutation.** Posts cash debit / other_income credit of `digester.annualRevenueCents` (1,000,000¢) and inventory debit / other_income credit of the digestate value, mints one integer kg lot and stamps `lastSettledYearIndex`.

**Duplicate guard.** A second call in the same year returns `ALREADY_SETTLED`; both codes are registered.

**Tool layer.** `diversification.ts:398-440` computes the inventory delta and posts an offsetting other_income/utilities entry, then reports `revenueCents`, `flatCashCents`, `digestateCoproductCents` and `coproductInventoryCents` separately; the reported cash is the flat 1,000,000¢.

**Observation.** Status exposes `lastSettledYearIndex` and `settlementDueDay: 365`.

## Conclusion

Flat cash posts once per year, duplicates fail safely and the caller cannot set the payment. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
