# Catalog-pin and config-provenance probe - testing-readiness record

Prompt: `prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md`.

Lens: make two incomparable runs look identical by swapping the catalog mid-season and varying a behaviour-affecting flag. Persona: an operator on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** The catalog is pinned by content hash at creation, refused on restore, and re-checked by manifest verification, so a hot swap cannot silently reprice a run. The weak point is configuration provenance: `buildResultProvenance` hardcodes ruleset/detail/cell size instead of recording the run's real config, and the opt-in run-config flags are absent from provenance and from adapter-drift detection.

## Documents

| # | Provenance path | Document | Headline |
|---|---|---|---|
| 1 | Pin at creation | [01-catalog-pin-at-creation.md](01-catalog-pin-at-creation.md) | `catalog.hash` stamped on the run and compared on restore. |
| 2 | No hot swap | [02-no-hot-swap.md](02-no-hot-swap.md) | Live runs hold the loaded bundle; the cache fingerprints content. |
| 3 | Config in provenance | [03-config-in-provenance.md](03-config-in-provenance.md) | Hardcoded labels and unrecorded feature flags. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/facade.ts`, `catalog/loader.ts`, `persistence/run-manifest.ts`, `runner/results.ts`, `validity/bundles.ts`, `cli/commands/replay.ts`.
- **committed-artifact** - `lat.md/provenance-integrity.md`, `lat.md/validity.md`, `lat.md/runner-internals.md`, `lat.md/design-decisions.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
