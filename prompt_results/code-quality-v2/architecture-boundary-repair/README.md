# Architecture boundary repair — re-audit (current source)

Read-only re-audit of layer-direction and import-cycle enforcement. Every previously reported finding was re-checked against current source.

**Verdict:** the documented layer order is only partially enforced. `bun run arch`, `bun run orphans`, and `bun run cycles` all exit 1; the previously proposed `FORAGE_STORAGE` leaf relocation has not landed; a new `call-vet.ts` upward import is both a boundary violation and an orphan. Documentation was corrected to state these gaps honestly.

Key documents: [findings-and-fixes.md](findings-and-fixes.md), [before-after-import-graph.md](before-after-import-graph.md), [verification.md](verification.md). No repository file was changed.
