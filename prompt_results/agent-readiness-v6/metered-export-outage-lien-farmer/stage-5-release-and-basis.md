# Stage 5 — Release and basis

**Verdict:** Fully functional. A posted payoff releases the lien, one metered settlement posts cash, and the export/generator asset is valued once in both NAV bases.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Payoff authority | `src/farmbench/tools/registry/finance-credit.ts#pay_off_lien:846` posts full debt payoff artifact | source-verified | pass |
| Release authority | `finance-credit.ts#release_lien:768`; `lender.ts#recordLienRelease:622-632` requires `hasLienPayoff` | source-verified | pass |
| One metered settlement | `power-system.ts#settlePowerExport:503-554` sequence guard + one ledger entry | source-verified | pass |
| NAV bases | `scoring.ts#computeNav:757`, `#forcedLiquidationBreakdown:1013`, `FORCED_LIQUIDATION_HAIRCUTS` | source-verified | pass |
| Asset valued once | `scoring.ts#automationCapitalCents:220-230` per asset; `navAssetTotalCents:1022-1045` adds `automationAssets` once | source-verified | pass |

## Complete trace

- **Exposed / reachable:** `pay_off_lien` then `release_lien` registered once each; release requires the posted payoff artifact and cash.
- **Executed:** release adds a `LIEN_RELEASE_PREFIX` application entry; subsequent export settlement passes `lienSaleGuard` and posts cash/other_income once.
- **Effective:** lien release changes settlement authority; cash rises by the state-derived credit; no caller price path.
- **Observable/recoverable:** `get_lender_status` discloses payoff/release state and enabling tools; refusals name `pay_off_lien`/`release_lien`.
- **Settled/durable:** one ledger posting; `finance.cashCents` synced; state survives ticks/year.
- **Repeatable/economical:** a second season requires a fresh payoff/release for a new pledge; asset value booked once in holding and forced-liquidation bases. Profitability not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `reportGridOutage`, `generatorUsable`, `lienSaleGuard`, `credit_request_seq` notice ids, `settlePowerExport`. Historical stage analysis above is retained.
