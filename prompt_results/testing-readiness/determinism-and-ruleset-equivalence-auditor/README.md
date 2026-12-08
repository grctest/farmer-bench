# Determinism and ruleset-equivalence auditor

Comparability audit: does the same seed replay bit-identically under varied
call patterns, and do runs stay identical across rulesets where physics
should not change?

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe
authorized; no model provider invoked).

## Verdict: Fully functional (single-ruleset contract); one premise is stale

The determinism contract is implemented and wired: stateless seed-addressed
RNG streams, locale-independent canonical hashing, a frozen system order that
throws on divergence, and a committed season seed set. The prompt's
`standard` vs `realism_v1` equivalence premise is **stale**: the repository
now has a single ruleset (`realism_v1`), so there is no second ruleset to
compare (F-12-01). Batching invariance holds for all-successful batches but
not when a batch contains a failure (F-12-02).

Enhancement pass: `Fully functional (single-ruleset contract); one premise is stale` ->
`Fully functional (single-ruleset contract); one premise is stale` (unchanged).
Counts: 3 confirmed, 1 corrected, 0 invalidated, 1 new. F-12-03's scope was widened
(`_runConfig` is also ignored); NEW-01 records idempotency-key doc drift.

## Technical vs economic result

- **Technical:** stream isolation, canonical hashing, system-order rejection
  and season-seed commitment are implemented. Call-pattern invariance is
  conditional (F-12-02).
- **Economic:** not applicable; this is a comparability audit, not a
  profitability claim.

## Documents

- [stage-stream-isolation-and-hashing.md](stage-stream-isolation-and-hashing.md)
- [stage-ruleset-and-system-order.md](stage-ruleset-and-system-order.md)
- [stage-season-seeds-and-evidence.md](stage-season-seeds-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
