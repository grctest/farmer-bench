# FarmBench individual-entity audit — futures position

Audit target: one instrument, futures position. Full rewrite against current source on 2026-11-28; all prior content replaced.

## Verdict

- **Overall**: **Partially functional**.
- **Technical support**: see verification.md.
- **Economics**: not established — source-only audit, **no runtime probe**.

## Findings

3 open: FUT-01/FUT-02 (Medium), FUT-03 (Low, informational). **Now-fixed this re-run**: none — all three prior findings re-verified as still present.

## Stage index

| # | Stage | Verdict | Finding |
|---|---|---|---|
| 01 | Identity and terms | Fully functional; alias duplication is informational | FUT-03 (Low, informational, open) |
| 02 | Opening and eligibility | Fully functional | none |
| 03 | Pricing and settlement math | Partially functional | FUT-01 (Medium, open) |
| 04 | Nightly life and deadlines | Partially functional | FUT-02 (Medium, open) |
| 05 | Cross-instrument gates | Fully functional | none |
| 06 | Reputation and standing | Fully functional (readout gap tracked in FUT-01) | none |
| 07 | Observation and alerts | Partially functional | FUT-01, FUT-02 (open) |
| 08 | Failure modes and recovery | Fully functional | none |
| 09 | Profit, invariants and repeatability | Not verifiable at runtime | open findings above |
| — | findings-and-fixes.md | detail + exact fixes + regressions | all |
| — | verification.md | audit posture and scope | — |

All material claims are **source-verified** against direct reads of current source and `lat.md/`.
