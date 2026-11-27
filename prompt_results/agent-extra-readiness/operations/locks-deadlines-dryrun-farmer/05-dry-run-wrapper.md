# 05 — Dry-run wrapper

## Question
Does `withDryRun` guarantee no live-state mutation during a preview?

## Documented intent
Docs: `invokeDryRun` deep-clones state/args and returns the original state.

## Source-verified trace
`dry-run.ts#withDryRun`:60-68 routes `dry_run===true` to `invokeDryRun`; `withDryRunEntries`:71-78 wraps groups. Registry applies it to all eleven domains (`registry.ts`:583). `invokeToolCore` explicitly skips `resolveOwnerExposure` when `dry_run===true` (`dispatcher.ts`:1489).

## Runtime probe
Runtime-probed (`--seed 1`): before/after `canonicalHash(session.run.state)` identical (`99ff8361…`), same object identity, `finance.debtCents` stayed 0 and ledger postings stayed 1.

## Verdict
**WORKS** — preview isolation confirmed by probe.

## Finding and fix
No defect.

**Fix:**
