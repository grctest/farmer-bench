# Streams and hashing

Cross-reference for invariants 1 and 2; full detail in [01-stream-isolation.md](01-stream-isolation.md) and [02-canonical-hashing.md](02-canonical-hashing.md).

## Summary

- **RNG streams:** `src/farmbench/core/rng.ts#RNG_STREAMS` (79 streams) + stateless `uniform` over `blake2b` with framed `domain|seed|stream` prefix and day/phase/index suffix. Probe confirmed weather/grid/herd/market draws cannot perturb one another; same coordinate on different streams yields distinct values.
- **Canonical hashing:** `src/farmbench/core/canonical.ts#canonicalHash` (SHA-256 over `farmbench-canonical-json-v1\0` + code-unit-sorted canonical JSON; `-0` normalized). Insertion-order and non-ASCII-key probes produced identical digests.
- **Cross-process/locale:** seed `1` replay (4 ticks) was bit-identical under `C.UTF-8`, `tr_TR.UTF-8` and `de_DE.UTF-8` with different timezones; catalog hash `052868c4…`, final hash `f18a34a8…`.
- **Archive root:** two consecutive `buildRunArchive` calls returned the same root `c9658c9c…`; manifest verify returned true.
- **Latent hazard:** three `localeCompare` sort sites in `src/farmbench` (see [findings-and-fixes.md](findings-and-fixes.md) F5) can reach observations/prompts; current values sort identically across tested locales but should use `compareCodeUnits`.
