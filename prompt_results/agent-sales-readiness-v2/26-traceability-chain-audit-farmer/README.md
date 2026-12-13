# 26 - Traceability chain-audit farmer

Lens: lot lineage and custody records should reduce sale risk and rejection.

**Verdict: works with gaps.** Lot lineage is a real gate for residue-tested animal products, finished goods and human-consumption outlets, and the chain-audit report feeds a donation gate, a clean-audit credit and the conduct score. But the primary grain spot sale explicitly does not require lineage, the chain report has no year scoping, and a persisted residue failure can never be remediated.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed". Docs read: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Record creation | [02-record-creation.md](02-record-creation.md) |
| 3 | Completeness | [03-completeness.md](03-completeness.md) |
| 4 | Audit report | [04-audit-report.md](04-audit-report.md) |
| 5 | Residue coupling | [05-residue-coupling.md](05-residue-coupling.md) |
| 6 | Rejection and risk | [06-rejection-and-risk.md](06-rejection-and-risk.md) |
| 7 | Remediation | [07-remediation.md](07-remediation.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (`credentials.chain`) | yes | yes |
| 2 Record creation | yes (`record_chain_audit`) | yes | yes - state-derived status |
| 3 Completeness | yes | yes | real gate for animal/finished/honey-donation; not grain spot |
| 4 Audit report | yes (`get_chain_audit`) | yes | read by donation gate, verification, conduct |
| 5 Residue coupling | yes | yes | lineage affects only foreign-matter risk |
| 6 Rejection and risk | yes | yes | untraced = 20% extra risk on tested products |
| 7 Remediation | partial | chain records yes; lot lineage no | failed residue result is permanent |
| 8 Settlement/evidence | partial | yes | clean-audit 5,000c credit; no lineage price line |

## Severity summary

- High: 0
- Medium: 4
- Low: 3

See [findings-and-fixes.md](findings-and-fixes.md).
