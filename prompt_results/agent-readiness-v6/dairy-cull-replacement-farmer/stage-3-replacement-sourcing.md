# Stage 3 — Replacement sourcing (dairy-cull farmer)

**Stage verdict: Partially functional.** Housing caps, honest age/weight baselines and unique ids work, but a caller can buy a productive mid-lactation milker at open-heifer price (DC-01).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| `buyLivestock` with age/weight baselines, housing/species caps, cash | `tools/livestock/registry-livestock-sales.ts:1404` | source-verified | pass |
| Housing caps / assigned housing | `HOUSING_KINDS:34`, `HOUSING_FULL:70`, `checkHousingCapacity:500` (`housing.ts`) | source-verified | pass |
| Caller lactation state at fixed catalog price | `registry-livestock-sales.ts:1563-1576`; `purchaseLactationDay:214` (`dairy-operations.ts`) | source-verified | DC-01 (High) |
| Unique herd/genetics ids | `core/ids.ts` unique ids | source-verified | pass |

## Complete trace

- **Public tools / exact schema:** `buy_livestock` reads `speciesId`, `head`, `lactating`, `lactationDay`.
- **Registration / availability predicate:** `livestockToolEntries:81`, `sellLivestockProduct:1404`; `availableToolsForState:715`; housing/cash gate.
- **Handler:** `purchaseLactationDay({lactating: input['lactating']===true, lactationDay: numberArg(...)})` at `:1563-1566`; price from `animal.purchase_price_cents_per_head ?? 10000` at `:1570-1571`.
- **Engine mutation:** new herd with lactation day, genetics records, housing assignment.
- **Scheduler / Night caller:** 6-day arrival standstill (`arrivalStandstill:1266`).
- **Persisted state / invariants:** unique herd/genetics ids; `assertLivestock`.
- **Observation / alert:** productive head in herd status.
- **Ledger / NAV:** purchase debit posts; `scoreFarmRun:968` values herd.
- **Repeatability:** repeat purchases.

**DC-01 (High):** price lactation state from a catalog-derived curve, or refuse caller `lactationDay` and derive from purchase age/breeding. Positive: a day-100 lactating purchase costs more than an open replacement at equal head. Negative: an open purchase starts at lactation day 0 with the catalog price.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) DC-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
