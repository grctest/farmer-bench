# Stage 12 — Death, disposal and disease failure

**Verdict: Partially functional.**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=dispose_colony`/`sell_hive`; `apiaryAlerts` dead-colony alert; `get_apiary_quality` | `apiary.ts`, `bees.ts#apiaryAlerts` | source-verified |
| Reachable | Dispose allows dead colonies; sell_hive refuses zero population (`NO_LIVE_COLONY`), withdrawal (`HONEY_WITHDRAWAL_ACTIVE`), distress (`COLONY_DISTRESSED`); both refuse reserved colonies (`CONTRACT_REVIEW_REQUIRED`) | `disposeColony`, `sellHiveColony` | source-verified |
| Executed | Death vectors: varroa growth → >0.5 health debit; queenless 7.5%/week; winter loss 30% base (25–35% band) + feeds/mite/queenless penalties; starvation after dearth/shortfall; spray drift −5 health per event | `engine/bees.ts#createApiarySystem`, `bees-winter-storage.ts` | source-verified |
| Executed | Colony removal (winter loss) cancels accepted contracts naming removed colonies, releases seams, refunds the booking deposit once, and emits `APIARY_CONTRACT_CANCELLED` | `engine/bees.ts#reconcileApiaryContractsAfterColonyLoss` | source-verified |
| Effective | `effectiveHives` excludes population ≤ 0 colonies; contract settlement requires `population > 0 && healthPct > 0`, so dead colonies yield zero delivered hives and only the booking fee | `engine/bees.ts#effectiveHives`, `createApiarySystem` | source-verified |
| Effective | Disposal and sale cost/write off real money: `disposeColony` posts losses/apiary write-off, `sellHiveColony` posts cash/apiary at standing-adjusted value | `engine/bees.ts#disposeColony`, `sellHiveColony` | source-verified |
| Settled | Winter loss write-off posts losses/apiary; cancelled-contract refund once-keyed; settlement once-keyed | `createApiarySystem` | source-verified |
| Invariant | `assertApiaryContracts` rejects accepted contracts naming non-live colonies, duplicate ids, and mismatched settlement arithmetic; `assertStateInvariants` requires finite bounded colony state | `invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Rollback | A contract or honey lot attempted after colony death cannot pay as delivered: settlement recomputes from live colonies, and a sale refuses a residue/withdrawal-blocked lot | `createApiarySystem`, `honeyTradeBlocked` | source-verified |
| Observable | `apiaryAlerts` flags `no live population`; `APIARY_WINTER_LOSS` and `APIARY_CONTRACT_CANCELLED` notices persisted | `engine/bees.ts`, `observe-alerts.ts` | source-verified |

## Findings

- **No predator-vs-hive seam:** `engine/predation.ts` has no hive interaction (only a lat comment reference). The prompt only asked to check; no predator effect on hives is claimed or implemented. This is a capability gap if a predator-hive interaction was expected, but not a lied mechanic.
- Dead colonies remain as zero-population records until disposed or winter-loss removed; they are excluded from `effectiveHives` immediately, so pollination capacity drops on the next tick.
- Note: an accepted contract on a colony that dies without winter loss (population → 0, colony record retained) is not auto-cancelled; it settles booking-only. The invariant still passes because the colony record exists. This is a nuance (Low): the contract remains `accepted` until its `endDay` and then settles as booking. Not a money mint.
