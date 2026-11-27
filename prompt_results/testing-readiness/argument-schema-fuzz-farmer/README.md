# Argument / schema fuzz farmer — testing readiness

Role: fuzzing client enumerating the tool registry (no live provider). Send no args, wrong types, aliases, unknown keys, oversized arrays and blank required alternatives; predictable rejections are passes, crashes or silent acceptance are findings. Seed `1`.

Docs consulted: `lat.md/tool-domains.md#Registry groups`, `#Schema fallbacks`, `#Argument normalization`, `#Result codes`, `lat.md/tools.md#Tool registry`, `lat.md/error-model.md#Error taxonomy`, `lat.md/public-api.md#Tool envelopes`, `lat.md/runner-internals.md#Guards, limits, and validation`, `lat.md/tool-catalog.md`, plus other non-test `lat.md/*.md` (headings pass) and `README.md`.

Evidence labels: **S** source-verified; **R** runtime-probed on a source copy with seed 1; **STALE** earlier claim now contradicted by current code.

Area docs: `schema-coverage.md`, `alias-normalization.md`, `error-stability.md`, `boundaries.md`, `envelopes.md`, `phase-availability.md`, `discoverability.md`; ranking in `findings-and-fixes.md`; probes in `verification.md`.

Verdict: the provider facade is fully closed and hand-written schemas enforce types, but generated dispatch schemas remain permissive — the single highest-value defect. Canonicalisation is implemented but not applied at the dispatcher seam.
