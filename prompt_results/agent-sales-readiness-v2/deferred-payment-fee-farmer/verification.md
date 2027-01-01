# Verification

Re-derived 2026-12-30 against the current `src/` and `lat.md/` tree. Evidence classes:
`source-verified` and `runtime-probed (seed 1)`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live callers in `src/` | Live-caller chain |
|---|---|---|---|---|---|
| `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` | yes | yes | yes | **0** | none (test-only: `tests/unit/engine/calibrated-finance.test.ts`) |
| `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` | yes | yes | yes | 1 | `settleDueForwardContracts` → `haircutCents` (line 1023) |

## Source files cited

- `src/farmbench/engine/calibrated-finance.ts` — present (`CONTRACT_FEE_BANDS.deferredPayStorage` line 48; helper line 111)
- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/market-system.ts` — present (`settleDueForwardContracts` call line 569)
- `src/farmbench/engine/finance/transfers-night.ts` — present (no deferred-pay storage posting; night settlement does not touch it)
- `src/farmbench/tools/registry/markets.ts` — present (`sign_marketing_contract` line 862)
- `src/farmbench/tools/registry/quotes.ts` — present (`get_contract_terms` 762, `get_contract_settlement` 818)
- `src/farmbench/tools/registry/market-channels.ts` — present (`get_market_standing` 475, `appeal_contract_default` 298)
- `src/farmbench/tools/registry/advanced-systems.ts` — present (`roll_forward_contract` 1472, `cancel_forward_contract` 1825)
- `src/farmbench/tools/registry.ts` — present (`REQUIRED_TOOL_ARGS.roll_forward_contract` line 592)
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`, `state/invariants.ts`, `scoring.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md#Forward contracts and collections` | yes |
| `lat.md/enterprise-economics.md#Chains and sale paths` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/scoring.md` | yes |

## Runtime probes (`--seed 1`)

All probes used `createRun({ seed: 1 })` + `createSession` + `invokeTool` from
`src/farmbench/runner/dispatcher.ts` and stopped within a handful of `end_phase` ticks
(no 365-day loop).

### P1 — orientation (`get_market_standing`, `get_observation`, `get_contract_terms`)

- `get_market_standing` → `{"defaults":0,"blacklistedBuyers":[],"counterpartyStanding":{},"directSales":{}}`.
- `get_observation` → no `contracts` key.
- `sign_marketing_contract` (deferred_pay, corn 1000 bu, delivery day 10, payment day 40,
  slot morning) → `OK`, `FWD-0-1-0001`, `priceCentsPerUnit: 460`, `paymentDay: 40`,
  `paymentYearIndex: 0`, `receivableCents: 0`.
- `get_contract_terms` → `feeBands` kinds:
  `hta_lock, hta_roll, hta_shortfall, basis_lock, minimum_price_premium, minimum_price_service`
  (no deferred-pay storage band).

### P2 — recognition and collection

- Injected 1000 bu corn lot, clock set to day 10 morning, `end_phase` once (market system
  runs with completed clock morning) → contract `status: 'pending_payment'`,
  `receivableCents: 460000`, `settlementCents: 460000`, `deliveredQuantity: 1000`;
  cash unchanged 10,000,000; ledger `receivables` +460,000 (gross, no 5,000 fee).
- Clock day 40 evening, `end_phase` → contract `status: 'settled'`,
  `receivableCents: 0`, ledger receivables back to 0, memo
  `Deferred payment received: FWD-0-1-0001`.

### P3 — buyer default (state-injected marker)

- `pending_payment` contract with 460,000 receivable at day 40 evening; injected
  `buyer_default:FWD-0-1-0001` (no tool writes this); `end_phase` →
  `status: 'settled'`, `receivableCents: 0`,
  memo `Deferred payment received (buyer default haircut 230000c): FWD-0-1-0001`,
  `blacklistedBuyers: ["spot_elevator"]`, `defaults: 1`.

### P4 — fail-closed cancel / rebooking

- `cancel_forward_contract` on `pending_payment` → `PRECONDITION_FAILED`
  `{"status":"pending_payment"}`.
- `roll_forward_contract {contractId}` → `VALIDATION_ERROR` (requires `positionId`/`position`);
  `roll_forward_contract {positionId}` → `UNKNOWN_CONTRACT {"contractId":""}`.
- `sign_marketing_contract` with extra `storageFeeCents`/`feeCents` → `VALIDATION_ERROR`
  (schema rejects unknown args).

## Summary

- Anchors checked: 2; missing: 0; unexported: 0; zero-caller: 1 (`deferredPayStorageFeeCents`).
- lat.md references unresolved: 0.
- Probes run: 4 (fixed seed 1, short tick counts).
- Verification gaps: no full 365-day season loop was run (operational cap); the
  day-365 behaviour of a deferred receivable spanning year boundaries rests on source
  reading of `paymentYearIndex` (invariants + tests), not a live probe.


## Implementation verification (2026-12-31)

Commands run after the fixes on the current tree (narrow, touched-file scope only):

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts` | 4 pass, 0 fail (22 expects) |
| `bun test tests/unit/v6-contract-derivatives-marketer.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/v6-coop-hedging-farmer.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-roll-cancel-fm.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/sales-readiness-v2-forward-hta-impl.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/sales-tails-contracts.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/engine/forward-floor-farmer.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/engine/markets-lien-buyer-default.test.ts -t "buyer-side default"` | 3 pass, 0 fail |
| `bunx biome check <touched files>` | 0 errors, 16 pre-existing lint warnings |
| `lat check md -- lat.md` | no new errors for `marketing-channels.md`/`scoring.md`; 1 pre-existing broken link at `lat.md/scoring.md:61` |
| `lat check` | 300 pre-existing repo-wide errors (none introduced by this report's edits) |

Targeted regression evidence added by this report:

- `tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts`:
  - deferred_pay signing charges 5,000c on 1,000 bu / 30 days, publishes the
    `deferred_pay_storage` band (5c/bu/month), and rejects a caller `storageFeeCents` arg;
  - delivery books the gross state-priced receivable, the receipt carries `feeCents = 5,000`,
    and the due evening collection moves the receivable to cash once;
  - a payment lag beyond `MAX_DEFERRED_PAYMENT_DAYS` returns `VALIDATION_ERROR`;
  - `roll_forward_contract {contractId}` succeeds for a deferred contract and advances the
    payment day past the new delivery day.

Existing tests run because they touch the affected paths that failed (all unrelated to this
report's edits and left untouched): `sales-readiness-buyer-reputation.test.ts` (F1/F2/F6),
`markets-finance.test.ts` (elevator/shrink + realized-loss shapes),
`markets-lien-buyer-default.test.ts` (malting settlement),
`p0-contracts-integrity.test.ts` (seller-shortfall payable message),
`runner/markets-tools.test.ts` (HTA info-network setup).
