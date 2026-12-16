# Stage 5: Solvency

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Night distress plus `get_insolvency_status` | `src/farmbench/engine/credit.ts#applyOverdraftDistress` (`:705`); `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Reachable | Negative cash, debt at the line, 10 negative days | `credit.ts:705-731` |
| Executed | Posts a bounded fee and an overdraft rating event once per year | `credit.ts:732-770` |
| Effective | `bankruptcyReason` is the single terminal authority | `src/farmbench/engine/scoring.ts#bankruptcyReason` |
| Observable | Notice plus the read-only insolvency status with liquidation order | `credit.ts:770+`; `lat.md/finance.md#Obligations, tax, and bankruptcy` |
| Settled | Balanced `fines`/`cash` fee, no free cash | `credit.ts:732-750` |
| Repeatable | Fee marker per crop year | `credit.ts:721-724` |

## Trace and notes

- `bankruptcyReason` returns the first applicable reason in a fixed order (`loan_default`, `payment_failure_cascade`, `insolvent` after three negative-NAV days, `persistent_negative_cash` after five days below -200,000c with debt at the line), shared by snapshots, dispatcher and scoring (`lat.md/finance.md#Obligations, tax, and bankruptcy`).
- Distress and NAV agree on the terminal outcome because the gate reads the same function; the distress fee itself is a cash debit, not a mint.
- **F-04 (Low):** the distress fee pushes cash further negative before the bankruptcy gate reads it, so the distress event can accelerate the terminal outcome; documented as a forced-distress fee but worth stating in the readout.
- Pledge/rating do not feed `bankruptcyReason` directly; they feed NAV and interest, so a downgrade matters only through those channels (F-02).

Findings: F-04.
