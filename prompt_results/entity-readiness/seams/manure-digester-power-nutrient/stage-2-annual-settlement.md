# Stage 2: Annual settlement

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `settle_biogas_revenue` (markets, `M/A/E`) | `diversification.ts:347-379` |
| Reachable | One installed digester | `diversified-enterprises.ts:1206-1214` |
| Executed | Flat annual revenue posted; digestate lot minted from head | `:1222-1290` |
| Effective | Revenue is `annualRevenueCents`, not metered or herd-scaled | `:1234` |
| Observable | Tool reports gross revenue, coproduct and cost | `diversification.ts:367-377` |
| Settled | Once key `biogas-settlement:<lifecycle>:<year>` + `lastSettledYearIndex` | `:1215-1221`, `:1472-1477` |
| Repeatable | `ALREADY_SETTLED` for the same digester/year | `:1216-1221` |

## Trace and notes

- **F-01 (High):** the tool overwrites the engine's net `revenueCents` with the gross `DIGESTER_ANNUAL_REVENUE_CENTS` and reports it as `flatCashCents` (`diversification.ts:361-376`), while the ledger actually credits cash `annualRevenue − digestateValue − digestateCost` (`diversified-enterprises.ts:1226-1289`). The agent is told cash is higher than it is.
- **F-02 (High):** retire then rebuild can settle twice in the same year and duplicate the digestate lot id. `nextDiversifiedAssetId` scans only live records (`:485-497`), so a rebuilt digester reuses `DIGESTER-<year>-1`; `diversifiedLifecycleKey` includes install day and capital (`:447-449`), so a different day yields a new once key, and `DIGESTATE-<id>-<year>` (`:1290`) can collide with the retained lot id.
- Digestate kg is `max(1, head × DIGESTATE_KG_PER_HEAD_PER_SEASON)` (`:1223`), so the lot is herd-scaled while revenue is flat.

Findings: F-01, F-02.
