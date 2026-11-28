# Stage 3 — Collateral

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`pledge_collateral`, `release_lien`, `request_credit collateralId=...`, `borrow_operating_line`; asset-derived value, pending pledges, headroom, duplicate pledges/releases, lien-sale guards, release recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | collateral/credit tools registered once. | source-verified |
| Reachable | requires eligible assets/collateral id. | source-verified |
| Executed | pledge/release markers written. | source-verified |
| Effective | base from eligible collateral; two classes hardcoded zero. | source-verified — M-43-1 |
| Observable/recoverable | unique ids; release recovery. | source-verified — M-43-2 |
| Settled/durable | markers persist. | source-verified |
| Repeatable/economical | notice ids reused after release. | source-verified — M-43-2 |

## Complete trace
- **Tool/action and schema:** `pledge_collateral`, `release_lien`, `request_credit`, `borrow_operating_line`.
- **Handler:** `tools/registry/finance-credit.ts:726,813`.
- **Engine mutation:** `lender.ts#recordCollateralPledge` / `#recordLienRelease`; `eligibleCollateralFromState:141`.
- **Scheduler/Night caller:** none for pledge.
- **Persisted state/invariants:** unique collateral markers; `lienSaleGuard` on outlets.
- **Observation/alert:** lender status shows pledged collateral.
- **Ledger/NAV:** `borrowingBaseFromState` feeds line limit.
- Exact symbols: src/farmbench/engine/lender.ts#eligibleCollateralFromState:141 / #borrowingBaseFromState:169 / #recordCollateralPledge / #recordLienRelease / #lienSaleGuard; src/farmbench/tools/registry/finance-credit.ts:726,813.

## Positive path
Pledge real inventory; assert base rises and lien-sale guards fire.

## Negative / guard path
Attempt to claim livestock collateral; assert it cannot raise the base (M-43-1); release and re-pledge same day; assert distinct notice ids (currently fails: M-43-2).

## Findings raised in this stage
M-43-1 (Medium), M-43-2 (Medium).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
