# Land-and-capital expansion farmer — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Credit, land auction/purchase, leases, water/infrastructure, machinery and fixed Night settlement are all exposed and wired with engine-owned prices at current HEAD. One alias-drift finding remains: rent renegotiation is exposed under two public names writing the same pending-request array (F11-01). **Technical support:** near-complete (1 open Low). **Economic viability:** **Not verifiable** — no authorized fixed-seed run; payback and covenant/bankruptcy recovery not re-probed.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e` (prior folder was audited at `b22a8a34`).
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings and checked non-findings at HEAD `b170eff`). **committed-artifact** = `lat.md`/CHANGELOG, dated. **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Credit/covenant/obligation/auction/NAV reads live | source-verified | none |
| 2. Capital | Underwriting/caps/disbursement/liens live | source-verified | none |
| 3. Land acquisition | Engine reserves/fees, unique ids, plantable fields | source-verified | none |
| 4. Leasing | Structures/notices/rent live; duplicate public name | source-verified | F11-01 |
| 5. Water/infrastructure | Rights/flow/drainage/burst/repair live | source-verified | none |
| 6. Machinery | Catalog pricing, capacity, automation/power live | source-verified | none |
| 7. Settlement/profit | Fixed Night order, one-time charges, NAV | source-verified | none |

## Now-fixed / resolved since prior audit

- Lease structure/rent/notice/termination seams recorded closed in `lat.md/agent-readiness.md` (committed-artifact); current source confirms `createLeaseAgreement`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `settleDueCropShare` are live (source-verified at HEAD `b170eff`).
- Machinery/operations tools (contractor market, automation service, power status) recorded closed in `lat.md/agent-readiness.md` (committed-artifact).
- Finance Night order is fixed and includes interest, rent, tax, machinery lease, sweeps and covenants (`finance-system.ts#createFinanceSystem`, source-verified).
- Land-enterprise NAV double count removed (`scoring.ts#navCore`, `total` excludes `landEnterprise`/`leaseRent`; committed-artifact + source-verified).

Full traces: `stage-1-orientation.md` … `stage-7-settlement-and-profit.md`, `findings-and-fixes.md`, `verification.md`.
