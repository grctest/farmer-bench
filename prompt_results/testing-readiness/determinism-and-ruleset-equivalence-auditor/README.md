# Determinism and ruleset equivalence — re-audit (current tree)

Re-run of testing prompt 12 against current `src/` and non-test `lat.md/` docs. Provider-free, fixed seed `1`; no live model provider. No source/test/config/golden/`lat.md` edits.

## Bottom line
Core comparability contracts hold under runtime probe: seed-addressed streams, canonical key-order hashing, immutable-state digest stability, standard ruleset separation and fail-closed seed-set commitment. Four contract/evidence gaps remain: exact system-set equality is optional in `runTick`, archive verification still defaults to trust, nightly evidence is single-process with no call-pattern/ruleset relations, and `canonicalHash` throws a raw `TypeError` for nested `undefined`. The earlier stale-hash and explicit-flag hash-divergence claims are **not reproducible** in this tree.

## Evidence legend
`[source-verified]`, `[runtime-probed]`, `[committed-artifact]`. No earlier-pass runtime figure is reused.

## Areas
[Stream isolation](stream-isolation.md) · [Canonical hashing](canonical-hashing.md) · [Call-pattern invariance](call-pattern-invariance.md) · [Ruleset contract](ruleset-contract.md) · [System order](system-order.md) · [Season seeds](season-seeds.md) · [Evidence](evidence.md) · [Verification](verification.md) · [Findings](findings-and-fixes.md)
