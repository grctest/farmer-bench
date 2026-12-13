# Records-and-logbook farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** The generic recordkeeping loop is live in source: `file_log_entry` files bounded entries, scheduler completion machine-logs recordable work orders, `get_records_status` reports coverage and due work, `verify_field` prices missing records and can backfill, chain audits validate against the published duty registry, and a clean audit posts a capped cash credit once. Open defects: the known M-38-1 due-list matching, and a compliance-penalty inversion where never filing costs one day of penalty while filing late costs the full lateness.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed in this unattended source-only batch, so avoided penalties, audit credits, rework and NAV across a complete-record versus deliberate-gap season are unproven.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Records/obligation readouts before an audit |
| [02-filing.md](02-filing.md) | `file_log_entry` validation, identity, retention |
| [03-gap-closure.md](03-gap-closure.md) | Completed work vs filed entries; who backfills |
| [04-filings.md](04-filings.md) | Regulatory filings, penalties, MMP sweep |
| [05-verification.md](05-verification.md) | `verify_field`, chain audit, clean-audit credit |
| [06-documents-and-programs.md](06-documents-and-programs.md) | Programme document closure and deadlines |
| [07-profit.md](07-profit.md) | Penalties, credits, rework and NAV across two seasons |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regressions |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Prior-audit status

- M-38-3 is intentional design per the brief and is not re-reported.
- M-38-1 remains open (re-derived in this pass; see R-38-01 in [findings-and-fixes.md](findings-and-fixes.md)).
