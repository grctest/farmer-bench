# Traceability chain audit — agent-readiness audit

Lens: lot lineage and custody records should reduce sale risk and rejection. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Chain-audit records are real persisted state with live readers
(neighbour-trade gate, verification, conduct telemetry) and lot lineage really gates livestock-product
and finished-good sales. But ordinary spot/elevator/contract sales never consult the chain audit, and
the tool's echo can claim `complete` for a record persisted as `missing`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Read tools expose report; no per-lot custody view. |
| 2 | Record creation | [02-record-creation.md](02-record-creation.md) | `record_chain_audit` persists state-derived rows. |
| 3 | Completeness | [03-completeness.md](03-completeness.md) | `traceabilityComplete` gates products/processing. |
| 4 | Audit report | [04-audit-report.md](04-audit-report.md) | Report has readers; not at ordinary outlets. |
| 5 | Residue coupling | [05-residue-coupling.md](05-residue-coupling.md) | Untraceable raises foreign-matter risk 0.2. |
| 6 | Rejection and risk | [06-rejection-and-risk.md](06-rejection-and-risk.md) | Traced vs untraced differ at product sale. |
| 7 | Remediation | [07-remediation.md](07-remediation.md) | Duties completed via real work orders. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands via gate avoidance, not price. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
