# Stage 6 — Distress interaction (v4)

## Intended behavior

`prompts/43` §3.6 requires covenant pressure to interact with overdrafts, emergency micro-credit and rating events, and supplier holds to be enforceable.

## Current state

**Works.** Overdraft distress (`src/farmbench/engine/credit.ts#applyOverdraftDistress:434-500`) still charges the `OVERDRAFT_DISTRESS_FEE_CENTS` and posts a rating event after three negative-cash days; `covenantsNight` invokes it (`src/farmbench/engine/finance/lending-night.ts:99-107`). **LC-13 FIXED:** `src/farmbench/engine/credit.ts#supplierHoldOnRecord:598-609` now matches any `supplier_hold:` prefix when no supplier is named (`:603-605`) and the exact supplier key when one is named; `request_credit` passes `supplierId || undefined` (`src/farmbench/tools/registry/finance-credit.ts:168-174`), so a hold can no longer be bypassed by omission. **LC-9 FIXED:** rating is derived from `creditRatingFromApplications` and caller `rating`/`primePct` are ignored (`finance-credit.ts:135-145`; probe `ignoredArgs:['rating','primePct']`), so a downgraded farm cannot self-certify A-rate credit.

**Broken/missing.** **LC-15 still-open:** `OVERDRAFT_DISTRESS` and `LIEN_RELEASED` notices have no enabling tool in `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`). **LC-10 residual:** the calibrated denial screen is computed from real state and reported but does not gate approval (`finance-credit.ts:175-191`, `:206-220`). Source-verified, runtime not re-probed.

## Fix

Map `OVERDRAFT_DISTRESS` → `borrow_operating_line` in `noticeEnablingTool`, and gate `creditDecision` on the computed denial screen.

## Verdict

Distress mechanics are live and supplier holds enforceable; notice discoverability and denial gating remain open.
