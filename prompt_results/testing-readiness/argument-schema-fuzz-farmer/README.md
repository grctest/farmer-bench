# Argument / schema fuzz farmer — re-audit (current tree)

Re-run of testing prompt 15 against current `src/` and non-test `lat.md/` docs. Provider-free, fixed seed `1`; no live model provider. No source/test/config/schema/golden/`lat.md` edits.

## Bottom line
The tool surface is robust: 502 registered tools, closed provider schemas, no crashes or half-applied mutations, stable `ok`/`rejected` envelopes. Runtime probing disproves the earlier claim that dispatch accepts arbitrary unknown keys — `get_observation{totally_unknown_key:1}` is now rejected. Remaining gaps: many declared argument keys have unbounded `{}` schemas in both views, `canonicalToolCode` is still not applied at the dispatch seam, alias normalization runs after validation, and `binId` is advertised but not aliased.

## Evidence legend
`[source-verified]`, `[runtime-probed]`, `[committed-artifact]`. All runtime results below were regenerated in this pass.

## Areas
[Schema coverage](schema-coverage.md) · [Alias normalization](alias-normalization.md) · [Error stability](error-stability.md) · [Boundaries](boundaries.md) · [Envelopes](envelopes.md) · [Phase/availability](phase-availability.md) · [Discoverability](discoverability.md) · [Verification](verification.md) · [Findings](findings-and-fixes.md)
