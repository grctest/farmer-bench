# No-op / subsistence control farmer — re-audit (current tree)

Re-run of testing prompt 10 against current `src/` and non-test `lat.md/` docs. Provider-free, fixed seed `1`; no live model provider. No source/test/config/golden/`lat.md` edits.

## Bottom line
The do-nothing control still establishes a reproducible floor and the canonical 4-phase/365-day clock runs without drift. Several documented assertions remain weaker than the docs: the invariant hub is Night-only by default (not every tick), deferred-upkeep debt has no `standard`-run NAV consumer, the idle observation omits just-posted Night activity, and the reference artifact is current but still unprofitable by design. The earlier "baseline fixture drift" claim is **resolved**.

## Evidence legend
`[source-verified]`, `[runtime-probed]`, `[committed-artifact]` as defined in the other testing-readiness folders. No earlier-pass runtime figures are reused.

## Areas
[Phase clock](phase-clock.md) · [Tick order](tick-order.md) · [Night settlement](night-settlement.md) · [Upkeep debt](upkeep-debt.md) · [Bankruptcy](bankruptcy.md) · [Score floor](score-floor.md) · [Persistence](persistence.md) · [Verification](verification.md) · [Findings](findings-and-fixes.md)
