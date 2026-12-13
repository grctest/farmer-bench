# Invariant-violation probe

Fail-fast audit of the single invariant gate: whether deliberately invalid farm state is attributed to exactly one subsystem instead of silently persisting. Source-only audit (no dispatcher probe, no test suite, no model provider); fixed setup seed 1, current `realism_v1` ruleset, 365-day horizon, runtime **not re-probed**.

## Overall verdict

**Partially functional.** The hub is a real single entry point and is wired to the tick, the per-call dispatcher commit, the facade (create/restore/phase) and snapshot reads. Most domain validators are structural and attribute cleanly. Four families of gaps remain:

1. `assertOrgHierarchy` validates a *healed* view of the hierarchy, so invalid persisted manager links are never rejected (`F-01`).
2. `assertLedgerBalanced` checks only sums, not that account totals equal the posting journal; the operating-line balance is not reconciled (`F-02`, `F-03`).
3. Work-order records are only partially validated; dangling references, stale bindings and unbounded ticks pass (`F-04`).
4. Many optional numeric fields accept `NaN`/`Infinity` because they use comparison-only range checks; canonical JSON rejects non-finite numbers later, outside the owning subsystem (`F-05`).

Lower-severity gaps: the domain-capability guard is tautological and throws an untyped `Error` (`F-06`), a post-handler invariant violation is reported as `VALIDATION_ERROR` rather than a harness fault (`F-07`), the catalog-reference reachability guard is not applied at per-call dispatch (`F-08`), and coverage validation still does not cross-check the mask against `doneAcres` or zone references (`F-09`).

## What was audited

| Document | Family | Result |
| --- | --- | --- |
| [hub-and-foundation.md](hub-and-foundation.md) | Hub composition, clock/ids/finance/land, foundation seams, org hierarchy, active domains | Partially functional (`F-01`, `F-06`) |
| [scheduler-and-coverage.md](scheduler-and-coverage.md) | Work orders, coverage masks, RLE fallback, resource bindings | Partially functional (`F-04`, `F-09`) |
| [ledger-and-money.md](ledger-and-money.md) | Balanced ledger, cash/term-loan parity, money and unit primitives | Partially functional (`F-02`, `F-03`) |
| [livestock-environment-and-manure.md](livestock-environment-and-manure.md) | Livestock/apiary, waste, manure, sensing/marketing/water, environmental/compliance seams | Functional with numeric-bound gaps (`F-05`) |
| [advanced-seams-and-persistence.md](advanced-seams-and-persistence.md) | Advanced systems, `invariants-extra`, canonical/persistence boundary | Functional with numeric-bound gaps (`F-05`) |
| [recovery-and-transactions.md](recovery-and-transactions.md) | Dispatcher rollback, batch transaction, phase advance, error taxonomy | Functional (`F-07`, `F-08`) |

Findings ranked by severity: [findings-and-fixes.md](findings-and-fixes.md). Method, evidence classes and what was not probed: [verification.md](verification.md).

## Probe design (static)

The intended probe (not executed) is the one in the task prompt: with `--seed 1`, drive legal-looking tool calls that push state toward impossible configurations and assert that each rejection names one subsystem. Because runtime probing is not authorized for this overnight run, each attempt below is audited from source: the guard that *should* fire, the code it throws, where the caller catches it, and whether the invalid state can survive.
