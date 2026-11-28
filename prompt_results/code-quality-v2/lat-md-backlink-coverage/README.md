# lat.md backlink coverage — read-only audit (re-run 2026-11-28)

Re-run of the backlink-maintainer audit against the **current** source and `lat.md/` graph. No repository file was edited; every proposed change is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior TypeScript engineer responsible for the knowledge graph and its `// @lat:` code backlinks. Grounding docs read first: `lat.md/lat.md`, `lat.md/navigation.md`, `lat.md/architecture.md`, `lat.md/public-api.md`, `lat.md/api-barrels.md`, `lat.md/testing.md`, plus the full non-test `lat.md/` corpus and `README.md` / `CONTRIBUTING.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read or edited.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | Inventory exports and backlinks |
| [step-2-section-coverage.md](step-2-section-coverage.md) | Section coverage for undocumented anchors |
| [step-3-link-specificity.md](step-3-link-specificity.md) | Whole-file → narrow symbol links |
| [step-4-leading-paragraphs.md](step-4-leading-paragraphs.md) | Leading-paragraph compliance |
| [step-5-navigation.md](step-5-navigation.md) | Navigation reachability |
| [step-6-validation.md](step-6-validation.md) | `lat check` / aggregate `check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked fixes + resolved items |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Mostly resolved; three focused anchor gaps remain.** All 16 prompt §4 anchors exist in current source, `facade.ts#snapshot` now has its backlink, and `architecture.md` prose now uses narrow `#symbol` links. Remaining work is limited to three lifecycle/benchmark anchors, four tool-surface anchors, and navigation reachability — not mass backlink addition. [runtime-probed / source-verified]

## Evidence labels

- **[source-verified]** — direct read of `src/`, `lat.md/`, `scripts/` on 2026-11-28.
- **[runtime-probed]** — `lat check` CLI, `tsc --noEmit`, `biome check`.
- **[committed-artifact]** — `package.json` scripts, `scripts/` config.

## Blockers

`bun` is not installed, so `bun run check` could not be executed. No runtime probe of a live model was performed; `--seed 1` is the fixed seed used where reproduction was needed.
