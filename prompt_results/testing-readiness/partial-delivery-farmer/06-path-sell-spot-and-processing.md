# Delivery path: spot elevator and processor pickup

## Paths covered

- `sell_spot` — `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (handler starts ~line 120).
- `sell_direct` — `src/farmbench/tools/registry/market-channels.ts` (line 499).
- `send_to_processing` — `src/farmbench/tools/registry/markets.ts` (line ~1875, head/processor path).
- `haul_load` / `settle_elevator` — `src/farmbench/tools/registry/logistics.ts` (buyer standing at lines 1657-1670).

## Relevant docs

- `lat.md/livestock-systems.md#Movement, processing, and reportables` — processor delivery gates and per-head settlement.
- `lat.md/community-welfare.md#Counterparty reputation` — blacklist and price/terms multipliers.
- `lat.md/finance.md#Ledger` — balanced posting for every sale.
- `lat.md/error-model.md#Validation boundaries` — typed rejection statuses.

## Observed behaviour (seed 1)

### Fractional head on processor delivery

[runtime-probed] `send_to_processing { herdId: 'H-001', headCount: 1.5 }` → `{ ok: false, status: 'rejected', code: 'VALIDATION_ERROR', data: { headCount: 1.5 } }`; state hash unchanged; invariants clean. The same call is rejected for `cull_livestock`-style reasons before `removeHeadAndValue` runs.

### Value conservation on an accepted processor delivery

[runtime-probed] `send_to_processing { herdId: 'H-001', headCount: 1 }` after earlier sales → head 56 → 55, value 44800 → 44000, reportable `herdValueRemovedCents: 800`, ledger `livestock` credit matches, `assertLedgerBalanced` clean. No value is minted or lost.

### Blacklist on `sell_spot`

[runtime-probed] With `marketSalePaths.blacklistedBuyers = ['elevator']`:
- `sell_spot { crop: 'corn', quantity: 100 }` (after advancing to evening) → `BUYER_SUSPENDED` with `{ crop: 'corn', buyer: 'elevator', enablingTool: 'appeal_contract_default' }`. State hash unchanged; invariants clean.
- With `reputation.counterparties.elevator.score = 0` → `BUYER_SUSPENDED`, `enablingTool: 'get_market_standing'`.
- Rejection precedes the `marketPrice` quote and `sellSpot` settlement; no price/quote is present in the rejection payload.

### Blacklist on `send_to_processing`

[runtime-probed] With `blacklistedBuyers = ['processor']`:
- `send_to_processing { herdId: 'H-001', headCount: 1 }` → `BUYER_SUSPENDED`, `enablingTool: 'appeal_contract_default'`; state hash unchanged.
- With `processor` score 0 → `BUYER_SUSPENDED`, `enablingTool: 'get_market_standing'`.

## Code reference

- [source-verified] `sell_spot` calls `buyerStandingBlock(state, COUNTERPARTY.elevator)` at line 198; the ranked-destination block calls `getBuyerStanding` (line 320) then `buyerStandingBlock` (line 321). The eligible-destination check uses the canonical alias resolver from `buyer-standing.ts#standingKeyForBuyer`, so `elevator`, `elevator-staff` and `spot_elevator` share one key.
- [source-verified] `send_to_processing` calls `getBuyerStanding(state, processorStandingKey)` (line 1890) then `buyerStandingBlock` (line 1891) before validating `headCount`.
- [source-verified] `sell_direct` calls `buyerStandingBlock(state, channelId)` at line 523 before quoting.
- [source-verified] `haul_load`/`settle_elevator` builds `standing = getBuyerStanding(state, dest)` then blocks (line 1657-1669).

## Score effects

- Blacklisted `sell_spot` / `send_to_processing`: zero state/ledger/NAV effect, typed `BUYER_SUSPENDED`. [runtime-probed]
- Accepted processor delivery: decreases herd value by exactly the removed book value and increases cash by the receivable settlement, keeping the ledger balanced. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** for these three outlets (fractional head rejected, value conserved, blacklist refused before a quote is returned). Minor ordering note: internal `getBuyerStanding`/`marketPrice` are evaluated before the block on the ranked-destination branch.