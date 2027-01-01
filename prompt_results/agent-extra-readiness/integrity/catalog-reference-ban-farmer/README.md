# The catalog reference ban farmer — audit report

Audit of `prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md` under one narrow lens: **stored state holds copied catalog ids, never live catalog objects.**

Re-derived from the current tree on 2026-12-29 with fixed-seed (`seed 1`) dispatcher probes, source verification, and the committed seed-1 reference artifacts.

## Verdict

**Post-implementation verdict (2026-12-31): the no-live-reference rule is live, observable and fail-closed on every commit and reload boundary, and all five findings recorded below are implemented and verified. Nothing is left partial or as follow-up.**

**Original audit verdict (2026-12-29):** Verified — the no-live-reference rule is live, observable and fail-closed on every commit and reload boundary; three smaller gaps remained in how the guarantee is recorded.

- `assertNoCatalogReferences` is called at the session boot (`src/farmbench/runner/dispatcher.ts:424`), before every mutating tool commit (`dispatcher.ts:1665`), at run creation (`src/farmbench/engine/facade.ts:222`), at both ends of `restoreRun` (`facade.ts:272`, `facade.ts:282`), at entry and exit of `endPhase` (`facade.ts:306`, `facade.ts:349`) and at the zone writer (`facade.ts:387`). A fixed-seed probe turned identity and shallow-copy contamination into `TypeError: farm state embeds 22 catalog object reference(s)`.
- A seed-1 run reported `0` shared references at opening, after `buy_livestock` (the catalog-EPD copy path), after 11 dispatcher phases (day 4 evening), in the `get_observation` payload, and after a JSON round-trip. `stateHash` survives the JSON round-trip byte-for-byte and no catalog definition row appears in serialized state.
- A catalog edit between sessions is blocked twice: the edited bundle hashes differently (`052868c4…` → `dd428f57…`), and both reopen paths refuse the stored state — `restoreRun` with `TypeError: run snapshot catalog hash does not match loaded catalog`, and `createSession` (`replay --resume` path) with `TypeError: run catalog hash … does not match loaded catalog … replay/resume requires the catalog the run was created with`.
- Gaps (all provenance/recording, none a reference leak) — **closed 2026-12-31** (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)): the published year artifact now writes and validates a `catalogHash` when present; the docs name `createSession` + `assertCatalogHashMatches` as the live reload guard and mark `restoreRun` as a public/test helper; `writeSnapshotImpl` now guards itself when a catalog bundle is supplied; `assertStateInvariants` reads the pinned `catalog.grainHandling`; and `CATALOG_PIN_MISMATCH` is a structured tool code mapped at the CLI/API boundary.

## Evidence classes

- `source-verified` — symbol/file citations read directly in the current tree.
- `runtime-probed` — fixed-seed (`seed 1`) probes run 2026-12-29 through the public tool dispatcher; commands and outputs in [verification.md](verification.md).
- `committed-reference` — committed seed-1 year-scale artifacts (`docs/reference/scripted-year-baseline.json`, `docs/reference/consequence-wheat-730d-baseline.json`). No live 365-day dispatcher rerun was performed (~10 s+ per simulated day).
- `lat.md` — design-intent citations.

## Stage reports

| Stage | Document | Evidence | Result |
|---|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | runtime-probed + source-verified | Observation carries stored ids (`cropId`, `id`) and no catalog definition rows |
| 2 | [02-catalog-load.md](02-catalog-load.md) | runtime-probed + source-verified | `hashCatalogBundle` is stable across reloads and content-bound; pinned on the run record |
| 3 | [03-state-population.md](03-state-population.md) | runtime-probed + source-verified | Catalog-derived writes (livestock EPDs, events) hold copies/ids; 0 shared refs after writes |
| 4 | [04-guard-invocation.md](04-guard-invocation.md) | runtime-probed + source-verified | Guard is live at boot, commit, run creation, restore, phase tick and zone writer |
| 5 | [05-mutation-probe.md](05-mutation-probe.md) | runtime-probed + source-verified | Edited catalog is refused on both reopen paths; stored state unchanged |
| 6 | [06-serialization.md](06-serialization.md) | runtime-probed + source-verified | State JSON holds ids, hash survives round-trip, guard passes after parse |
| 7 | [07-long-season-check.md](07-long-season-check.md) | runtime-probed + committed-reference | Decoupling holds across 11 dispatcher phases; seed-1 year artifact exists but lacks the catalog hash |
| 8 | [08-evidence-settlement.md](08-evidence-settlement.md) | runtime-probed + committed-reference | Run provenance records `catalogHash`; catalog edits cannot relabel a settled run |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) — evidence classes, live-caller chains, probe log, limitations

## Method

- Read only the design docs named by the prompt: `lat.md/state-seams.md#Catalog references`, `lat.md/catalog-domains.md#Registers and realism data`, `lat.md/state-model.md`, `lat.md/catalog-loaders.md`, plus root `README.md`; `plans/`, `deferred/`, `lat.md/tests/` and `lat.md/.cache/` were not read.
- Every prompt-named symbol was resolved to its file, export status and live production caller chain.
- Probes ran from `/tmp/catprobe/` (no repo mutation); `src/`, tests, catalogs, config and `lat.md/` were not modified. Probe sources are reproduced in [verification.md](verification.md).
