# Stage 7 — Single posting of cash and receivables (flower enterprise)

Verdict: **Fully functional** for the settlement path. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| One sale posting | `settleFloristDemand` posts one `cash` debit / `crop_sales` credit for the settled revenue | Pass |
| Once per crop per day | Settlement key `${yearIndex}:${cropId}:${day}`; a second call returns `ALREADY_SETTLED` | Pass |
| Rejected lot never becomes cash | Cull/failed-holding lots are refused (`QUALITY_REFUSED`) and leftovers stamped cull | Pass |
| Ledger balanced | `postLedgerEntry` enforces debit = credit | Pass |
| Lien honoured | Flower lots route through the shared `lienSaleGuard`/sale gates; pledged lots refuse | Pass |
| Receipt reconciliation | Settlement record persists sold/culled bunches and revenue | Pass |

Trace: `settleFloristDemand` → `postLedgerEntry`; `flowerDemand.settlements`. No finding.
