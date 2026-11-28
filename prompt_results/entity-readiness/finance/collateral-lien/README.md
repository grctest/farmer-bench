# FarmBench individual-entity audit — collateral and lien

Audit target: one instrument, collateral and lien. Full rewrite against current source on 2026-11-28; all prior content replaced.

## Verdict

- **Overall**: **Partially functional**.
- **Technical support**: see verification.md.
- **Economics**: not established — source-only audit, **no runtime probe**.

## Findings

3 open: LIEN-02/LIEN-03/LIEN-04 (all Low, one informational). **Now-fixed this re-run**: LIEN-01 RESOLVED — canonical alias schema parity now provided by JSON-driven TOOL_ARG_KEYS_BY_NAME.

## Stage index

| # | Stage | Verdict | Finding |
|---|---|---|---|
| 01 | Identity and terms | Partially functional | LIEN-02 (Low, open) |
| 02 | Opening and eligibility | Fully functional | none |
| 03 | Pricing and settlement math | Partially functional | LIEN-04 (Low, open); LIEN-01 resolved |
| 04 | Nightly life and deadlines | Fully functional | none |
| 05 | Cross-instrument gates | Fully functional | LIEN-03 (informational, open) |
| 06 | Reputation and standing | Fully functional | none |
| 07 | Observation and alerts | Partially functional | LIEN-02 (Low, open) |
| 08 | Failure modes and recovery | Fully functional | none |
| 09 | Profit, invariants and repeatability | Not verifiable at runtime | open findings above |
| — | findings-and-fixes.md | detail + exact fixes + regressions | all |
| — | verification.md | audit posture and scope | — |

All material claims are **source-verified** against direct reads of current source and `lat.md/`.
