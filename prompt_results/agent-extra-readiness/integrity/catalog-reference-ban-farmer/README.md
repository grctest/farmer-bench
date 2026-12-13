# Catalog reference ban farmer - agentic readiness audit (re-run)

Fresh audit of the current source for one narrow lens: **stored state holds copied ids, never
live catalog objects**. Prompt: `prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md`.
Output: `prompt_results/agent-extra-readiness/integrity/catalog-reference-ban-farmer/`.
Source-only audit: no dispatcher probe or season was run in this re-run (runtime not re-probed).

## Verdict

**Pass with one binding gap and three defense-in-depth gaps.** The guard is live at run
creation, restore, phase commit and session boot; the catalog is frozen, hashed over every
domain, and detached at the commit boundary. One live CLI path (`replay --resume`) builds a
session from a persisted run without comparing the stored `catalogHash` to the loaded catalog,
so a catalog edit can change a stored run's derived behavior there. See
`findings-and-fixes.md` (0 Critical, 0 High, 1 Medium, 3 Low).

## Technical result

- `assertNoCatalogReferences` has five facade callers plus session boot:
  `src/farmbench/engine/facade.ts:219` (createRun), `269`/`279` (restoreRun, before and after the
  clone), `307`/`349` (endPhase, before the tick and after detach), and
  `src/farmbench/runner/dispatcher.ts:396` (createSession).
- `detachCatalogReferences` runs after every tick (`facade.ts:343-349`) so catalog leaves copied
  into state (events) become self-contained clones without changing canonical bytes.
- `hashCatalogBundle` canonicalizes all bundle domains plus provenance
  (`src/farmbench/catalog/loader.ts:421-457`), cache hits re-verify the hash (`loader.ts:215`),
  the bundle is deep-frozen (`loader.ts:324`), and `restoreRun` refuses a snapshot whose catalog
  hash differs (`facade.ts:262-265`).
- State seams carry no catalog object fields: the only catalog imports under
  `src/farmbench/engine/state/` are validation data in `invariants.ts:13` (grain-handling JSON)
  and a type-only import in `opening-scenarios.ts:8`.
- Tests cover identity rejection, shallow-copy fingerprinting, catalog scoping, scalar type
  distinction, detach exemption, opening-state cleanliness and catalog-clone mutation isolation
  (`tests/unit/engine/enh-slice-20.test.ts:42-88`;
  `tests/property/engine/state-canonical.test.ts:130-162`).

## Economic result

This lens changes no settlement or profitability rule. The catalog hash binds provenance for
reproducibility; no season was re-run, so no profitability claim is re-derived here.

## Evidence and method

- Evidence classes used: source-verified (file:line) and committed-artifact (tests/docs).
- No dispatcher probe was authorized by the re-run rules. Fixed setup if run later: seed 1,
  current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Design docs read: `lat.md/state-seams.md`, `lat.md/catalog-domains.md`,
  `lat.md/state-model.md`, `lat.md/catalog-loaders.md`, plus root `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Catalog load | [stage-01-02-orientation-and-catalog-load.md](stage-01-02-orientation-and-catalog-load.md) |
| 3 State population, 4 Guard invocation | [stage-03-04-state-population-and-guard.md](stage-03-04-state-population-and-guard.md) |
| 5 Mutation probe, 6 Serialization | [stage-05-06-mutation-and-serialization.md](stage-05-06-mutation-and-serialization.md) |
| 7 Long-season check, 8 Evidence | [stage-07-08-long-season-and-evidence.md](stage-07-08-long-season-and-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
