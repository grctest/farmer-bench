# Stage 3 - Replacement sourcing

Do `buy_livestock` and reared replacements use honest age/weight/performance baselines, respect housing/species caps and cash, and produce productive head with real genetics records?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `buy_livestock` is a registered livestock-sales entry |
| Reachable | Pass | cash, housing headroom and species cap checked before mutation |
| Executed | Pass | `buyLivestock` posts the ledger and appends the herd/movement |
| Effective | **Partial** | caller lactation day is accepted at the fixed catalog price (DC-01) |
| Observable/recoverable | Pass | rejections (`HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`) are specific and non-destructive |
| Settled/durable | Pass | purchase posts once and a movement row persists |
| Repeatable | Pass | purchase can repeat until the cap is reached |

## Trace

- **Tool/schema:** `buy_livestock` (`species`/`speciesId`, `head`/`headCount`, `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred`, `replacesHerdId`, ...).
- **Registration/availability:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, registered through the livestock sales group.
- **Handler:** `buyLivestock`.
- **Engine mutation:** `src/farmbench/engine/housing.ts#checkHousingCapacity`; herd append/merge; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`; `postLedgerEntry`.
- **Scheduler/Night caller:** purchased head enter the normal Night herd pass.
- **Persisted state/invariants:** `state.livestock`, `HerdState.lactationDay`, movement rows; `assertLivestock`.
- **Observation/alert:** herd status reflects new head; starter feed/water reserves are seeded for three days.
- **Ledger/NAV:** `livestock` debit, `inventory` debit for starter feed, `cash` credit.
- **Source symbols:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/dairy-operations.ts#purchaseLactationDay`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- **Evidence class:** source-verified (read at `registry-livestock-sales.ts:1846-1859, 2089-2108` and `dairy-operations.ts:304-318`).

## Assessment

Most baselines are honest: age comes from the purchase contract or growth curve, never a caller flag; swine sow count is capped; feed/water reserves are booked to inventory rather than minted. Housing checks species cap first, then structure headroom.

**DC-01 (High):** for a *new* dairy herd the handler writes the caller's `lactationDay` straight onto the herd (`registry-livestock-sales.ts:2095-2097`) while charging `pricePerHead * head` from the catalog (`:1856-1859`). `purchaseLactationDay` only clamps the number to 0..305; it does not price a mid-lactation animal. A caller can therefore buy a fresh-calved milker for the heifer price. Restocking an *existing* herd correctly ignores `lactating`/`lactationDay` (`:1939-1945`).
