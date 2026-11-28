# Determinism and comparability guard — re-audit (current source)

Read-only re-audit of seeded replay and whole-run comparability. All prior findings were re-checked against current source.

**Verdict:** seed-addressed draws work — two fixed-seed runs matched on all 13 sampled dated rows, and RNG stream/day/index addressing is correct. However, both whole-run comparability gates are red (`golden` catalog-hash drift, `reference:check` seed-2 drift), one locale-dependent tie-break remains in an agent-visible payload, and the default CLI seed is still non-deterministic.

Key documents: [findings-and-fixes.md](findings-and-fixes.md), [step-3-dated-occurrences.md](step-3-dated-occurrences.md), [verification.md](verification.md). No repository file was changed.
