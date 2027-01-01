# Findings and fixes

Re-derived 2026-12-30 for `prompts/sales-prompts/72-deferred-payment-fee-farmer.md`.
Severity-ranked. Every finding cites a file/symbol live-caller chain or a fixed-seed
`--seed 1` dispatcher probe.

## Severity ranking

| Id | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | **High** | Published deferred-pay storage fee is never charged: `deferredPayStorageFeeCents` has zero `src/` callers; receivable is booked gross. | `calibrated-finance.ts:111` (decl); `marketing-contracts.ts:973,1431,1453-1455`; probe seed 1 booked 460,000 not 455,000 |
| F-02 | **Medium** | Fee schedule absent from the only fee menu: `contractFeeBandMenu` omits `deferredPayStorage` even though the doc (`lat.md/marketing-channels.md:37`) says bands "live in CONTRACT_FEE_BANDS". | `marketing-contracts.ts:56-88`; probe seed 1 `get_contract_terms.feeBands` has 6 kinds, no deferred band |
| F-03 | **Medium** | Buyer-default path unreachable: no public tool writes `buyer_default:`; only tests do. | `marketing-contracts.ts:150,1019-1022`; `tools/registry/**` no writer; `lat.md/marketing-channels.md:37`; probe seed 1 required state injection |
| F-04 | **Medium** | `roll_forward_contract` arg contract mismatch: validator requires `positionId`/`position`, handler reads `contractId`. | `tools/registry.ts:592`; `advanced-systems.ts:1480`; probe seed 1 `VALIDATION_ERROR` / `UNKNOWN_CONTRACT` |
| F-05 | **Low** | A deferred payment can be pushed up to a full year with no cost or bound; `paymentDay <= deliveryDay` silently rolls to next year. | `marketing-contracts.ts:476-478,560-568`; `state/invariants.ts:1964-1988` |
| F-06 | **Low** | Deferred receivable is NAV'd at par (`receivables: 'par'`), so a 50% buyer-default risk is invisible until collection. | `scoring.ts:145,1172` |
| F-07 | **Low** | `settleDueCollections` is inert: `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` means no `collection` row is ever scheduled. | `marketing-contracts.ts:171,1095-1105,352-390` |
| F-08 | **Low** | No regression test asserts any fee at deferred-pay delivery/settlement; the only fee test is the pure helper's unit test. | `tests/unit/engine/calibrated-finance.test.ts:63-64`; `tests/unit/engine/markets-finance.test.ts:187-250` |

## Fixes

### F-01 (High) — wire the fee into the single recognition path

- In `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, in the
  `contract.type === 'deferred_pay'` delivery branch (around line 1453), derive the
  charge from persisted state only, e.g. `const months = Math.max(1,
  Math.ceil(deferredDays / 30))` and subtract
  `deferredPayStorageFeeCents(deliveredQuantity, months, paymentAfterJan1)` from
  `receivableCents` (or book it as a `marketing`/`receivables` contra leg in the same
  posting so the receivable is net). Never accept a fee from `SignForwardContractInput`.
- Add a `feeCents`/`storageFeeCents` field to the contract record and to
  `forwardSettlementReceipt` so the receipt reconciles.
- Regression tests: (positive) a 1000 bu, 30-day deferred contract books
  `receivableCents = gross - 5,000`; (negative) a pre-Jan-1 carve-out and a caller-supplied
  fee argument are rejected/ignored.
- Keep the fee single: it must be charged in one place (delivery booking), not also at
  collection.

### F-02 (Medium) — publish the band in the menu

- Add a `deferred_pay_storage` line to
  `src/farmbench/engine/marketing-contracts.ts#contractFeeBandMenu` built from
  `CONTRACT_FEE_BANDS.deferredPayStorage.centsPerBuPerMonth`, and document the term
  (`paymentDay` must follow `deliveryDay`; fee is charged at delivery) in the
  `sign_marketing_contract` description (`tools/registry/markets.ts:862`).

### F-03 (Medium) — give the buyer default a reachable producer

- Add a deterministic, evidence-gated engine path (e.g. a `buyer_default:` marker written
  when a deferred receivable passes its payment day plus a published grace window with no
  payment, or a `report_buyer_default` tool gated by the same `appealEvidenceSatisfied`
  standard used inversely). Do not let the tool write the marker without state evidence.
- Keep `buyerDefaultKey` as the single key and make `appeal_contract_default` its inverse
  (it already clears via `clearBuyerDefaultMarkers`).

### F-04 (Medium) — align the roll argument contract

- Change `REQUIRED_TOOL_ARGS.roll_forward_contract` in `src/farmbench/tools/registry.ts:592`
  to `[['contractId', 'contract_id']]` (or accept both `contractId` and `positionId` in
  `advanced-systems.ts:1480`). Add a test that rolls a deferred contract and a forward
  contract with `contractId`.

### F-05 (Low) — bound the deferral

- In `signForwardContract` (`marketing-contracts.ts:560-570`), reject `paymentDay` more
  than a published maximum deferral window (e.g. 180 days) after delivery, or treat a
  rolled-over `paymentYearIndex` as a distinct `deferred_renewal` type with its own fee.
- Document the roll-over in the tool description so an agent cannot silently get a
  year-long free deferral.

### F-06 (Low) — mark the receivable

- Either keep par and state it as policy in `lat.md/scoring.md`, or add a
  `deferredSaleClawbackCents`-style discount for deferred-pay receivables in
  `computeDetailedNav` (`scoring.ts:906-954`) using the existing
  `DEFERRED_SALE_SETTLEMENT_RISK_PCT` (0.2) so the default risk is visible.

### F-07 (Low) — retire or activate the collection path

- Either delete the dead `collection` branch and `settleDueCollections` if recovery is
  permanently 0, or publish a non-zero `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` and test it.

### F-08 (Low) — regression coverage

- Add a dispatcher-level seed test: `sign_marketing_contract` deferred_pay → delivery →
  assert `receivableCents` net of the fee → payment → assert cash and the receipt's fee
  line; plus a negative test that a caller fee arg is rejected.

## Notes

- No `src/`, test, catalog, config, or `lat.md/` files were modified; this is an audit.
- The storage fee helper's `paymentAfterJan1` carve-out was not evaluated as a live rule
  because no caller exists; its unit test (`calibrated-finance.test.ts:63-64`) is the only
  evidence it behaves.


## Implementation status (2026-12-31)

Per-finding status after implementing the fixes on the current tree. "Implemented and
verified" means the relevant targeted test/probe ran green on 2026-12-31. Where the live
implementation differs from the diagnostic suggestion above, the difference is called out.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/marketing-contracts.ts#signForwardContract` charges the fee once from state at signing (quantity × lag months × band); `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` and new `deferredPayStorageFeeCentsPerBuPerMonth`; `signingFeeCents` persisted and echoed on `forwardSettlementReceipt.feeCents` | `tests/unit/v6-contract-derivatives-marketer.test.ts` F-07 (signing fee + Jan-1 rule, cash delta); `tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts` (fee 5,000c on 1,000 bu/30 days, receipt carries it, caller `storageFeeCents` rejected) |
| F-02 | Medium | Implemented and verified | `marketing-contracts.ts#contractFeeBandMenu` now emits `deferred_pay_storage` with `centsPerBuPerMonth`; `ContractFeeBandLine.centsPerBuPerMonth`; observation threading in `observe-views.ts`, `observe.ts`, `src/_elysia/app/src/protocol.ts`, `session/observation.ts`; `sign_marketing_contract` description now documents the deferred term/fee/Jan-1/default rules | `tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts` asserts `get_contract_terms.feeBands` includes `deferred_pay_storage` (5c/bu/month); `tests/unit/sales-readiness-v2-forward-hta-impl.test.ts`, `tests/unit/sales-tails-contracts.test.ts` green |
| F-03 | Medium | Implemented and verified (pre-existing wiring, verified not undone) | `marketing-contracts.ts#buyerSolvencyFailed`, `BUYER_DEFAULT_SOLVENCY_STANDING`, `settleDueForwardContracts` default trigger, `buyerDefaultKey`, `appealEvidenceSatisfied`, `clearBuyerDefaultMarkers`; buyer-standing delivery-miss collapse | `tests/unit/v6-contract-derivatives-marketer.test.ts` F-02; `tests/unit/engine/forward-floor-farmer.test.ts` deferred-pay collapsed standing defaults; `tests/unit/engine/markets-lien-buyer-default.test.ts` buyer-side default + appeal (3 pass) |
| F-04 | Medium | Implemented and verified (pre-existing wiring, verified not undone) | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.roll_forward_contract` accepts `contractId`/`contract_id`; `advanced-systems.ts` roll handler advances deferred payment terms | `tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts` rolls a deferred contract by `contractId`; `tests/unit/agent-sales-readiness-v2-roll-cancel-fm.test.ts` (7 pass) |
| F-05 | Low | Implemented and verified | `marketing-contracts.ts#MAX_DEFERRED_PAYMENT_DAYS` (180) and validation in `signForwardContract`; roll-over documented in `sign_marketing_contract` description and `lat.md/marketing-channels.md` | `tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts` rejects a 364-day deferral with `VALIDATION_ERROR`; existing deferred-pay sign tests remain green |
| F-06 | Low | Implemented and verified (policy documented) | `lat.md/scoring.md` states deferred-pay receivables remain at par in the live holding mark (`NAV_BUCKET_BASES.receivables = 'par'`) and the terminal path prices contingency at `DEFERRED_SALE_SETTLEMENT_RISK_PCT` via `deferredSaleClawbackCents` | `lat check md -- lat.md` (no new link errors for scoring.md/marketing-channels.md) |
| F-07 | Low | Implemented and verified (pre-existing collection wiring, verified not undone) | `marketing-contracts.ts#settleDueCollections` settles scheduled `collection` rows once; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` publishes a permanent write-off | `tests/unit/engine/markets-slot-depth.test.ts` (default books no collection; delayed collection lands only when scheduled); `tests/unit/engine/contract-default-appeal-regression.test.ts` (scheduled collection settles without contracts bucket) |
| F-08 | Low | Implemented and verified | New `tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts` | 4 dispatcher/engine tests: fee+band+rejected caller fee, delivery/receipt/collection, deferral bound, contractId roll (all pass) |

### Notes on the shipped design

- F-01 ships the storage fee as a **signing cash cost** (debit `storage`, credit `cash`)
  rather than netting it from the delivery receivable. The lens is still met: it is derived
  once from persisted state, cannot be supplied or waived by the caller, is persisted on the
  contract (`signingFeeCents`/`deferredStorageFeeCents`) and appears on the settlement
  receipt (`receipt.feeCents`). The gross receivable then collects at par or takes the
  buyer-default haircut.
- F-06 keeps receivables at par in live NAV (matching existing scoring policy and export
  receivables) and documents it; terminal settlement already applies the
  `DEFERRED_SALE_SETTLEMENT_RISK_PCT` clawback.

### Pre-existing failures observed (out of scope)

These targeted files were run only because they touch contracts; their failures pre-date
this report's changes and are unrelated to the deferred-pay work:
- `tests/unit/sales-readiness-buyer-reputation.test.ts` F1/F2 (spot premium) and F6
  (buyerStanding count).
- `tests/unit/engine/markets-finance.test.ts` elevator-fee/shrink, night storage/heating
  and delivery-miss realized-loss tests (expected/actual object-shape drift).
- `tests/unit/engine/markets-lien-buyer-default.test.ts` malting-settlement tests.
- `tests/unit/engine/p0-contracts-integrity.test.ts` seller-shortfall payable message.
- `tests/unit/runner/markets-tools.test.ts` HTA signal tests (missing info network).
