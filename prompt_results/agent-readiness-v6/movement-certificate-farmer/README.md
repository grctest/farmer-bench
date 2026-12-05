# 74 — Movement-certificate farmer: audit index

Overall verdict (source-traced, runtime NOT re-probed): **Partially functional** — with one **Critical** defect.

| Axis | Result |
|---|---|
| Technical support | Partially functional — movement issuance, arrival standstill, reportable standstill and all-outlet sale gates are source-traced live, but movement history can grow to 257 rows against a ≤256 invariant (MV-01, Critical), no verification action samples movement records (MV-02, still open), and `standstill_status` is blind to arrival standstill (MV-03). |
| Economic viability | **Not verifiable** — movement itself posts no revenue; it enables sales priced in prompt 73's paths. No authorized fixed-seed run was performed; generic reference seeds are unprofitable (committed-artifact, `README.md:3`). |

Evidence: source-verified unless labelled otherwise. Seed/ruleset/horizon: no runtime probe; prompt horizon 365 days. Post-remediation notes re-checked: `MOVEMENT_RECORD_CAP` does re-export `HERD_MOVEMENT_CAP` as one authority (confirmed, not re-reported); MV-01 in the prompt shorthand referred to that cap split — the cap/invariant defect found here is a distinct current-source issue (MV-01 below), and the prompt's refuted rollover concern does not hold against current arithmetic.

## Stages
- [1 Orientation](1-orientation.md) — Partially functional
- [2 Logging and certificates](2-logging-certificates.md) — Partially functional (Critical cap defect)
- [3 Arrival discipline](3-arrival-discipline.md) — Partially functional
- [4 Standstill and quarantine](4-standstill-quarantine.md) — Partially functional
- [5 Verification](5-verification.md) — Not functional (MV-02)
- [6 Sale interplay](6-sale-interplay.md) — Partially functional (core parity)
- [7 Profit and repeatability](7-profit-repeatability.md) — Not verifiable / blocked at cap

## Findings
[findings-and-fixes.md](findings-and-fixes.md): MV-01 Critical (257>256), MV-02 Medium still-open (verification), MV-03 Medium (standstill_status blind), MV-04 Medium (evasion head/scope validation), MV-05 Medium (certificate rolls off cap), MV-06 Low (full rows in paged read), MV-07 Low (premisesId not moved).

## Verification
[verification.md](verification.md). No tests/checks run; nothing outside this folder modified.
