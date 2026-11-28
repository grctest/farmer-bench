# FarmBench individual-entity audit — forward marketing contract

Audit target: one instrument, forward marketing contract. Full rewrite against current source on 2026-11-28; all prior content replaced.

## Verdict

- **Overall**: **Partially functional**.
- **Technical support**: see verification.md.
- **Economics**: not established — source-only audit, **no runtime probe**.

## Findings

4 open: FWD-01/FWD-02/FWD-03 (Medium), FWD-04 (Low, informational). **Now-fixed this re-run**: none — all four prior findings re-verified as still present.

## Stage index

| # | Stage | Verdict | Finding |
|---|---|---|---|
| 01 | Identity and terms | Fully functional | none |
| 02 | Opening and eligibility | Fully functional | none |
| 03 | Pricing and settlement math | Fully functional; citation drift is informational | FWD-04 (Low, informational, open) |
| 04 | Nightly life and deadlines | Partially functional | FWD-03 (Medium, open) |
| 05 | Cross-instrument gates | Fully functional | none |
| 06 | Reputation and standing | Fully functional | none |
| 07 | Observation and alerts | Partially functional | FWD-01, FWD-02, FWD-03 (open) |
| 08 | Failure modes and recovery | Partially functional (FWD-03 disclosure) | FWD-03 (open) |
| 09 | Profit, invariants and repeatability | Not verifiable at runtime | open findings above |
| — | findings-and-fixes.md | detail + exact fixes + regressions | all |
| — | verification.md | audit posture and scope | — |

All material claims are **source-verified** against direct reads of current source and `lat.md/`.
