# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- The premium is folded into the settled amount at four outlets and posted to cash; the application fee and paid reinstatement are cash outflows.
- Suspension is persisted and visible in status; a withheld premium emits a notice.
- Audit draws are seeded per application/seed/clock, so a fixed seed reproduces the outcome.
- No committed `--seed 1` artifact isolates a certified sale or a failed audit; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission and removal. Evidence gap: no committed probe of the failed-audit path.

## Evidence

Source-verified: `engine/certifications.ts#resolveCertificationSale`,
`#auditCertificationsNight`; `tools/livestock/registry-livestock-sales.ts`.
Committed-artifact: `lat.md/compliance-trade.md` "Certifications",
`lat.md/validity-evidence.md`. Runtime-probed: none.
