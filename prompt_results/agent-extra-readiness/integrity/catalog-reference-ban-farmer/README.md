# Catalog reference ban — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: stored state holds copied ids, never live catalog objects.

**Verdict:** the guard is live on create/restore/tick boundaries and the suspected "missing on some state paths" seam is not present. Gaps: identity-only detection against the currently loaded bundle, no per-call guard in the invoke path, and no agent-visible catalog binding.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | State ids vs catalog definitions not shown to agent |
| 2 Catalog load | [02-catalog-load.md](02-catalog-load.md) | `hashCatalogBundle` stable identity |
| 3 State population | [03-state-population.md](03-state-population.md) | Tools copy ids; guard rejects object refs |
| 4 Guard invocation | [04-guard-invocation.md](04-guard-invocation.md) | Live on create/restore/tick, not per invoke |
| 5 Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Foreign-bundle object identity escapes guard |
| 6 Serialization | [06-serialization.md](06-serialization.md) | Deep clone at restore; hash binds bundle |
| 7 Long-season check | [07-long-season-check.md](07-long-season-check.md) | No season-long reference leak observed in source |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Rule enforced but agent cannot observe it |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings, severity-ranked |

Key docs: `lat.md/state-seams.md#Catalog references`, `lat.md/catalog-domains.md#Registers and realism data`, `lat.md/state-model.md`, `lat.md/catalog-loaders.md`, plus root `README.md`.
