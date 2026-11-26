# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Not functional.** Generic invariants hold on the happy path, but ordinary repeated filing creates duplicate notice ids that fail `assertStateInvariants` on the next `runTick`, and there is no insurance-specific invariant to bound indemnity, claim state or settlement. No 365-day runtime run was executed, so terminal-state durability is not verified.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `assertStateInvariants` runs after every `runTick` and on persisted reads | source-verified | `engine/tick.ts#runTick` :102-104; `lat.md/invariants.md:5`; `lat.md/remediation-state.md:15` |
| The hub checks notice and scheduled-item id uniqueness | source-verified | `engine/state/invariants.ts#assertUniqueIds` :789-844 (notices :826-829, scheduled :830-833) |
| The hub checks ledger balance and `finance.cashCents` equality | source-verified | `engine/state/invariants.ts#assertLedger` :697-711; `engine/ledger.ts#assertLedgerBalanced` :214-228 |
| No insurance-specific validator is composed into the hub | source-verified | `engine/state/invariants.ts#assertStateInvariants` :89-149 (no insurance call); search of `engine/state/invariants*.ts` finds no insurance/claim validator |
| `report_crop_loss` can emit a duplicate notice id on a second same-day call | source-verified | `tools/registry/insurance.ts:226-242` (id at :229); dispatcher idempotency key includes round (`runner/dispatcher.ts#idempotencyKey` :775-793), so separate rounds are not cached |
| `claim_non_crop_loss` can emit a duplicate notice id and double-pay on a second same-day call | source-verified | `tools/registry/insurance.ts:817-860` (id at :853), :834-849 (claim count), ledger posting :817-833 |
| Late notice / blocked claim / wrong-phase / invalid amount paths reject safely | source-verified | `insurance.ts:186-197` (`MISSING_DOCUMENT`), :209-215 (`VALIDATION_ERROR`), :244 (`CLAIM_LATE`); `runner/dispatcher.ts:1015-1035` (`PHASE_NOT_ALLOWED` at night), :1156-1179 (schema validation), :1390-1407 (typed handler errors) |
| `insufficient_evidence` guard path is not reachable through the appeal tool | source-verified | `tools/registry/insurance.ts:430` forces `policy.claimDocumentsComplete === true`; `engine/insurance-engine.ts:359-366` |
| Year-boundary settlement guard exists for crop claims | source-verified | `engine/insurance-engine.ts:599-601`, :644-649; `engine/finance/insurance-night.ts:102` |
| A fixed-seed 365-day run using insurance was not executed | source-verified (process fact) | no dispatcher probe authorized by the prompt; no `bun test`/check chain run |
| Committed reference artifacts exist but are for scripted drivers | committed-artifact | `README.md:3-5`; `docs/reference/scripted-year-baseline.json` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** all eight insurance tools plus status reads; generated closed schemas (`registry.ts#fallbackInputSchema` :243-256), broad dispatch schemas (`registry.ts#validationSchemaFor` :221-240), `validateToolArgs` (`tool-validation.ts:39-71`), alias normalization (`registry-types.ts#normalizeToolArgKeys` :276-317).
- **Registration / availability predicate:** `TOOL_REGISTRY` :380-429; `TOOL_BY_NAME` :432-441; `availableToolsForState` :498-517; `providerVisibleTools` :520-522.
- **Handler:** `insurance.ts:67-876`; typed/validation rejection paths at :209-215, :661-668, :776-787, :433-439.
- **Engine mutation:** policy fields, notices, scheduled items, ledger/cash; mutation only returned as new state on success.
- **Scheduler / Night caller:** `runTick` (`tick.ts:80-106`), `createFinanceSystem` (`finance-system.ts:86-146`), `settlementSweepsNight` (`lending-night.ts:94-116`).
- **Persisted state + invariants:** `assertStateInvariants` :89-149 — duplicate notice ids from IA-01/IA-02 fail it; no insurance rule exists to catch a payout without a covered loss.
- **Observation / alert:** `buildObservation` (`observe.ts:1669`) filters notices and publishes deadlines; notices at `observe-views.ts:2212-2229`.
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:132-191`) keeps postings balanced; `scoreFarmRun` (`scoring.ts:813`) reads cash/receivables; overpayments are not detected by any invariant.
- **Exact source symbols:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → handler → engine mutation → `insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS.**
- **Reachable — PASS.**
- **Executed — PARTIAL:** wrong-phase and validation paths fail safely, but successful filings can corrupt notice identity.
- **Effective — PARTIAL.**
- **Observable and recoverable — PARTIAL.**
- **Settled and durable — FAIL:** duplicate notice ids breach the shared invariant hub on the next tick; money can be minted without a covered event.
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-01 (Critical)** invariant crash from duplicate crop-loss notice id.
- **IA-02 (Critical)** non-crop double-pay + duplicate notice id.
- **IA-03 (Critical)** PP repeatable payout.
- **IA-12 (Low)** add insurance-specific invariant validators.
- **IA-15 (Medium)** `insufficient_evidence` guard path unreachable through the public tool.
