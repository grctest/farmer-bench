# Contractor-only capacity-guard farmer — re-audit (current tree)

Re-run of testing prompt 09 against the current `src/` and non-test `lat.md/` docs. Provider-free, fixed seed `1`; no live model provider, no source/test/config/golden/`lat.md` edits. This is analysis only.

## Bottom line
A zero-owned-machine farm can still transact: seeded pools/quotes, 25% cancellation, standing writes, Night booking settlement and truck-slot bounds all hold. Three gaps remain — capacity readout is owned-fleet only, the two contractor quote tools disagree about agent-adjusted rates, and the new overlap guard returns an **unregistered** result code (a harness fault). The earlier "overlapping windows accepted / only start week charged" finding is **fixed in this tree** (commit `d65e9624`).

## Evidence legend
Every claim below is tagged `[source-verified]` (direct current-source read), `[runtime-probed]` (executed against the current tree), or `[committed-artifact]` (checked-in reference fixture). No runtime result is carried over from the earlier pass.

## Areas
- [Quote and book](quote-and-book.md)
- [Capacity](capacity.md)
- [Cancellation](cancellation.md)
- [Reputation](reputation.md)
- [Work-order completion](work-order-completion.md)
- [Dead-end check](dead-end-check.md)
- [Profit](profit.md)
- [Verification](verification.md)
- [Findings and fixes](findings-and-fixes.md)
