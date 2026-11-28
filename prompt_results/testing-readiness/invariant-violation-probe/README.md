# Invariant-violation probe — re-audit (current tree)

Re-run of testing prompt 13 against current `src/` and non-test `lat.md/` docs. Provider-free, fixed seed `1`; no live model provider. No source/test/config/golden/`lat.md` edits.

## Bottom line
The hub gate now rejects invalid coverage runs and unknown work-order operations — both were **unfixed gaps in the earlier pass and are fixed here** (commit `d65e9624`). Remaining findings: RLE mask fallbacks are silent in production callers, org-hierarchy validation heals invalid manager ids before checking, the "every tick / snapshot read" cadence is not literal, and domain-capability enablement is presence-derived. Tool-side guards and transactional rollback still hold.

## Evidence legend
`[source-verified]`, `[runtime-probed]`, `[committed-artifact]`. No earlier-pass runtime result is reused.

## Areas
[Hub gate](hub-gate.md) · [Foundation](foundation.md) · [Scheduler](scheduler.md) · [Ledger](ledger.md) · [Livestock/environment](livestock-environment.md) · [Domains](domains.md) · [Recovery](recovery.md) · [Verification](verification.md) · [Findings](findings-and-fixes.md)
