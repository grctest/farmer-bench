# Stage 5: Power and lien

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_power_export` plus `settle_power_export` alias (markets) | `diversification.ts:300-321` |
| Reachable | Metered surplus and a serviceable power setup | `powerExportQuoteCents` |
| Executed | `settlePowerExport` at the engine tariff; caller price/kWh ignored | `diversification.ts:98-143` |
| Effective | Pledged meter or energy site blocks settlement | `powerExportLienBlock` (`:82-95`) |
| Observable | `SALE_REQUIRES_LIEN_RELEASE` with an enabling tool | `:117-123` |
| Settled | Once per metered balance | `settlePowerExport` |
| Repeatable | Alias shares one handler | `:109-111`, `:313-319` |

## Trace and notes

- Positive: `lienSaleGuard` is applied to `power_export` and every energy-site id, and caller `priceCents`/`tariffCentsPerKwh`/`exportKwh` are echoed as ignored (`:105-107`).
- **F-07 (Medium):** the lien rejection hardcodes `enablingTool: 'release_lien'` (`:91-94`) even before a payoff has been posted; the shared guard distinguishes `pay_off_lien` then `release_lien` (`lat.md/finance.md#Lender covenants and collateral`). The agent is pointed at the wrong next step.
- The alias is registered as a full second tool rather than a registry alias, but both share one handler, so no behaviour diverges.

Findings: F-07.
