# Stage 7 — Failure modes and recovery (`lime`)

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.
The prior L-8 defect (unregistered `LIME_AGRONOMIC_WINDOW_CLOSED`) is **resolved** in
current source.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | All lime rejection codes are registered; `apply_lime` schema admits the aliases that trigger each guard. |
| Reachable | pass | Each refusal returns with the original `state` and a specific code/reason/enabling tool. |
| Executed | pass | Dispatcher `requireToolResultCode` no longer throws for the agronomic-window code; `toolStatusForCode` classifies it as `rejected`. |
| Effective | pass | Refusals are non-destructive: no ledger, inventory or work-order mutation on the failing path. |
| Observable/recoverable | pass | `LIME_SPREADER_REQUIRED` names `buy_machine`/`configure_machine`; window refusal reports pH and ceiling; inventory refusal reports requested/reserved/available. |
| Settled/durable | pass | Failed/rejected calls do not enter `state.workOrders`; `reservedInventoryQuantity` ignores `complete|cancelled|failed` orders and releases reservations. |
| Repeatable/economical | pass (technical) | Retry after buying/fitting a spreader, delivering lime, or lowering pH succeeds; no harness-fault classification. |

## Evidence matrix

| Failure mode | Exact code / source symbol | Evidence class | Verdict |
|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` at `registry-work-order-lime.ts:110-116`, with `requestedTons`, `reservedTons`, `availableTons`; registered `tool-codes.ts:264,743` | source-verified | specific, non-destructive, recoverable via `order_input` |
| Insufficient cash | purchase `INSUFFICIENT_FUNDS` at `input-market.ts:840-849`; COD variant `COD_REQUIRED` at `inputs.ts:419-428` | source-verified | specific, posts nothing |
| Out-of-window (pH ≥ 7) | `LIME_AGRONOMIC_WINDOW_CLOSED` at `registry-work-order-lime.ts:173-179`; registered at `tool-codes.ts:670` and in `DOMAIN_REJECTION_CODES` at `:909` | source-verified | L-8 resolved: `rejected`, not `HARNESS_ERROR` |
| Wrong spreader / missing kit | `LIME_SPREADER_REQUIRED` with `buy_machine`/`configure_machine` at `registry-work-order-lime.ts:137-172`; registered `tool-codes.ts:312` | source-verified | specific, enabling tool named |
| Wrong product / unit | `VALIDATION_ERROR` "liming requires a soil-amendment product priced per ton" at `registry-work-order-lime.ts:47-60` | source-verified | rejects caller-forged product/unit |
| Caller-forged rate (VRA) | VRA delegates rate from zone pH (`registry-work-order-lime.ts:402-405`); all caller rate aliases nulled at `:427-430`; `lime:*` redirected to `apply_lime` (`observability-variable-rate.ts:159-160`) | source-verified | caller rate ignored on VRA path |
| Caller-forged price | price keys are `REJECTED_PRICE_ARG_KEYS`, echoed in `ignoredArgs` by `dispatcher.ts#withIgnoredPriceArgs:160-184`; catalog price authoritative | source-verified | cannot override economics |
| Duplicate application / replay | dispatcher idempotency key = `callId` + hash(name,args,phase,round) (`tools.md:21`); `createOperationWorkOrder` gives each order a unique sequence id; reservations prevent overselling stock | source-verified | same-call replay cannot double-post; distinct calls are legitimate split orders |
| Unknown field / zone | `UNKNOWN_FIELD` (`:39-41`), `UNKNOWN_ZONE` in VRA (`:370-378`) | source-verified | specific, non-destructive |
| Zoned soil-test pending | `SOIL_TEST_PENDING` + `enablingTool: get_soil_status` (`:380-390`) | source-verified | specific recovery path |

## Complete trace

- **Public tool/action & schema:** `apply_lime`, `variable_rate_apply`, `order_input`,
  `cancel_input_order`, `activate_work_order` (scheduler group).
- **Registration / availability:** one entry each; `toolStatusForCode` (`registry-types.ts:434-452`)
  maps registered non-harness codes to `rejected`; `envelope` calls
  `requireToolResultCode` (`dispatcher.ts:725`) which throws only for unregistered codes.
- **Handler:** guards execute in the order field → product → rate → zone/acres →
  inventory+reservation → spreader → pH ceiling → booking → activation. No mutation
  occurs before `createOperationWorkOrder`.
- **Engine mutation:** only on success (`crop-operations.ts#applyLimeWorkOrder`);
  settlement shortfall throws `exceeded reserved inventory` and is recorded by the
  scheduler as `settlementFailedReason` + `CROP_SETTLEMENT_FAILED` notice rather than an
  illegal transition — a guarded, non-minting path.
- **Scheduler/Night caller:** `machine-capability.ts:719-...` re-checks the kitted bound
  spreader at dispatch; `finance-night.md` "Settlement trust boundaries" documents the
  same no-double-post discipline.
- **Persisted state & invariants:** `state/invariants.ts:962-1033`,
  `invariants-foundation.ts:68-72,825-837`.
- **Observation/alert:** phase-lock rejections report `lockedUntilPhase`
  (`tools.md:33`); enabling-tool hints normalized by `noticeEnablingTool`.
- **Ledger/NAV settlement:** rejected purchase/booking never reaches `postLedgerEntry`;
  cancellation posts a balanced refund; NAV unchanged on rejection.
- **Evidence class:** source-verified. Runtime behavior not re-probed.

## Notes / open items

- **Resolved since prior audit (L-8):** the earlier report said
  `LIME_AGRONOMIC_WINDOW_CLOSED` was unregistered and could classify as a harness
  error. Current `tool-codes.ts` registers it in `TOOL_RESULT_CODE_LITERALS` (line 670)
  and `DOMAIN_REJECTION_CODES` (line 909); `isKnownToolCode`/`toolStatusForCode` now
  keep it as a retryable `rejected` outcome.
- **Resolved since prior audit (L-2):** the earlier report said lime bookings had no
  inventory reservation. Current `createLimeWorkOrder` calls
  `reservedInventoryQuantity(state, effect => effect.kind === 'lime_soil' ? effect.tonsPerAcre : null)`
  at `:107-115` and refuses oversubscription; completion consumes exactly that reserved
  tonnage (`crop-operations.ts:702-738`).
