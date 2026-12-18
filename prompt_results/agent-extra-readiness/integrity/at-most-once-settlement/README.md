# At-most-once settlement farmer — agent-readiness audit

Lens: **ecosystem credits cannot be paid twice by the explicit settlement tool and the Night auto-settlement path**. Persona: an AI agent running one 365-day season through the public tool surface, trying to drive one verified ecosystem record through `settle_ecosystem_credits` and then through the Night auto-settlement passes, and reading the ledger for duplicate `credits settled` postings.

Method: static source trace only. Per the operator brief, no tests, benchmarks or season simulations were run; every claim below is a file/symbol trace with a live-caller chain (or a committed-artifact reference).

## Verdict

**At-most-once holds at the ledger; the documented dual-path settlement does not exist in a 365-day season.**

- All three settlement writers (explicit tool, `advanceFinancialLifecycles`, `expireEcosystemRecordsForState`) post through one shared once key, `ecosystemSettlementOnceKey`, and `postLedgerEntry` refuses a second posting with the same key (`src/farmbench/engine/ledger.ts#postLedgerEntry`). No static path was found that credits the same field-year twice.
- The typed completion marker plus note is written by every paying path and is checked by every paying path before payment, so the explicit tool and the Night passes cannot both pay one record.
- **But** an in-season enrollment always ends in `yearIndex + 1` (`addYears`), and the benchmark season runs year 0, days 1–365 only. Neither Night settlement pass can ever see a newly expired record during a scored season, so the "Night auto-settlement" half of the dual-path guarantee is dead in the benchmark and only the explicit tool can settle a credit.
- The two Night passes also duplicate settlement authority with different price sources and different idempotency behaviour, and one of them can write a `credits settled` marker without any ledger posting.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Eligibility is discoverable, but the read surface never distinguishes verified from settled. |
| 2 | Explicit settlement | [02-explicit-settlement.md](02-explicit-settlement.md) | Live, reachable, pays once, writes typed marker + note under the shared once key. |
| 3 | Night auto-settlement | [03-night-auto-settlement.md](03-night-auto-settlement.md) | Live code, dead in-season: term end is always in year 1, the run stops at year 0 day 365. |
| 4 | Record-completion guard | [04-record-completion-guard.md](04-record-completion-guard.md) | Marker blocks a second payment on every path; one Night pass can write it without paying. |
| 5 | Dual-path probe | [05-dual-path-probe.md](05-dual-path-probe.md) | Not exercisable in-season; static sequence analysis shows no double-credit even in longer runs. |
| 6 | Related controls | [06-related-controls.md](06-related-controls.md) | `claimPayoutCents` and `settleEnergyContracts` both carry persisted once markers at their live callers. |
| 7 | Ledger reconciliation | [07-ledger-reconciliation.md](07-ledger-reconciliation.md) | One cash/other_income pair per field-year; duplicate once keys are rejected ledger-wide. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Exactly-once is evidenced; the 365-day season cannot demonstrate the two-path case. |

Full severity-ranked list with fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 7 |

## Evidence labels

- **source-verified** — read directly in this checkout (file/symbol cited).
- **committed-artifact** — an existing committed scenario or doc that exercises the path (cited, not executed here).
- **static-trace** — the conclusion follows from the cited control flow and arithmetic; no runtime execution.
- **runtime-probed** — none. The operator brief forbids tests, benchmarks and season simulations, so the fixed-seed `--seed 1` probe is replaced by a live-caller chain in every stage document.
