# Stage 10 - Failure modes and recovery

## Evidence matrix

| Forced guard | Outcome | Source | Non-destructive / no mint |
|---|---|---|---|
| Caller-supplied price | ignored; `ignoredArgs` reports it | `diversification.ts:620-626`; `markets-specialty.ts:1258-1327` | yes |
| Wrong-crop bushel revenue | flower bunches refused by bushel outlets | `engine/market-sale-paths.ts:278-298`; `engine/flower-enterprise.ts:43-76` | yes |
| Labour with no hours | `postFlowerCutLabour` returns a reason, no posting | `engine/labor.ts:258-261` | yes |
| Labour without worker/PPE | reason returned, no posting | `engine/labor.ts:246-257` | yes |
| Waived cooler cost | Night posts operating cost; capacity gate refuses overload | `engine/market-system.ts:438`; `infrastructure-assets.ts:480-522` | yes |
| Cull sold as grade a | persisted grade read; cull refused at florist | `engine/flower-quality.ts:240`; `flower-enterprise.ts:313-329` | yes |
| Demand exceeded | `CAPACITY_EXCEEDED` + `hold_flowers` | `flower-enterprise.ts:297-299`; `diversification.ts:633-635` | yes |
| Double sale | once key `ALREADY_SETTLED` | `flower-enterprise.ts:285-289` | yes |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `market-channels.ts:742`; `markets-specialty.ts:951` | yes |
| Stale asset in NAV | structures removed on sale; infrastructure asset state checked | `engine/scoring.ts:578-589`; invariants | yes |
| Partial sale | remainder stamped `cull` and lost | `flower-enterprise.ts:371-402` | **destructive** |

## Trace

Most guards are specific and non-destructive. Two paths fail the standard: the partial-sale cull destroys saleable inventory, and the demand cap can be bypassed through non-florist outlets (so "demand exceeded" is only guarded on one path). No path was found that mints cash: the settlement posts actual revenue against consumed bunches and disposal posts a cost.

## Verdict

**Partially functional.** Guards are good except partial-sale culling and the demand-cap bypass.
