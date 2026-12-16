# Stage 8: Profit, invariants and repeatability

Verdict: **Not verifiable** · Evidence class: **source-verified arithmetic; no runtime probe**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Year reconciliation needs the payment, fee and compliance ledgers | `programs.ts:1677`; `compliance-trade.md#Compliance filings` |
| Reachable | A second season needs the election to be re-readable; `fsaElectionDayFor` scans persisted markers | `programs.ts:146-185` |
| Executed | Night rechecks every gate each year; `fsa_paid:<year>:<crop>` is year-scoped so year two is not blocked by year one | `programs.ts:1508` |
| Effective | Payment year marker and ledger once key are independent guards | `programs.ts:1693-1696` |
| Observable | `get_programs` payment readout per elected crop | `observe.ts:1348` |
| Settled | NAV includes program receivables only via the advisory readout; cash posts at Night | `information-programs.md#Final program readout` |
| Repeatable | Not proven: no 365-day run was executed in this audit | — |

## Trace and notes

- Technical support is established at the source level (stages 2-7); a terminal 365-day run without harness faults is *not* established, so this stage stays **Not verifiable**.
- Economics cannot be settled source-only. The payment is bounded by the 10% ARC cap or the PLC price-loss formula, but enrollment cost, compliance cost and the caller-controlled benchmark mean no fixed-seed profit number is trustworthy here.
- Invariants: the FSA payment path only appends a balanced ledger entry and an application marker; `assertStateInvariants` re-validates ledger/cash equality on the next tick (`lat.md/invariants.md#Invariant hub`).
- Repeatability risk: the payment only runs on exactly day 215; a resumed run that skips the day would silently lose that year's payment (Low; see F-06).

Findings: F-06 (Low).
