# Stage 6 — Pricing and reputation

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Fee/fine constants exported from `food-safety.ts` (`:231,239`); the `run_residue_test` schema has no fee/fine field. |
| Reachable | Pass | Every failed-sale and failed-screen path computes from the constants. |
| Executed | Pass | `feeCents = RESIDUE_TEST_FEE_CENTS` (`:292`), `result.fineCents` from `residueTestOutcome` (`:317`); caller `feeCents`/`fineCents` are in `FORBIDDEN_RESULT_ARGS` and echoed. |
| Effective | Partial | Fee and fine are integer cents and rule-owned. The fine is conditionally dropped when cash is short (**LAB-H2**). `RESIDUE_TEST_FEE_CENTS` is not published to a read tool (**LAB-M3**). |
| Observable / recoverable | Partial | Result data publishes `feeCents`, `feePosted`, `fineCents`, `finePosted`, `fineKey`; no read tool quotes the fee before purchase. |
| Settled / durable | Partial | Fee posts once; fine is once-keyed per product:lot:year in the sale path (`registry-livestock-sales.ts:920-940`) but only marker-guarded in the lab path (LAB-L3). |
| Repeatable / economical | Partial | No caller price can override; the cash gate can cancel a fine. |

## Rule-owned economics

| Constant | Value | Source |
|---|---|---|
| `RESIDUE_TEST_FEE_CENTS` | 1,500c | `food-safety.ts:239` |
| `RESIDUE_TEST_FINE_CENTS` | 30,000c | `food-safety.ts:231` |
| `RESIDUE_NAV_PASS_CREDIT_CENTS` | +100c / passing lot | `scoring.ts` |
| `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS` | −500c / failing lot | `scoring.ts` |
| `RESIDUE_NAV_BUCKET_CAP_CENTS` | 10,000c | `scoring.ts` |

## Buyer standings / callers cannot override

- `sellLivestockProduct` reads the persisted `counterpartyStanding.livestock_buyer`
  (default 70) and writes `max(0, score - 10)` on a failed sale
  (`registry-livestock-sales.ts:914-985`). No caller argument can set buyer standing,
  grade or price; those keys are ignored/echoed (`ignoredLotOutletArgs`).
- The lab screen itself does not touch buyer standing or reputation (stage 11).

## Findings

- **LAB-H2**, **LAB-M3**, **LAB-L3**.
