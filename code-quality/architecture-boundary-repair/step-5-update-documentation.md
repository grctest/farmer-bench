# Step 5 — Update documentation (PROPOSED link moves)

Per the spec, when a symbol is relocated the `// @lat:` backlink and the
`lat.md/` wiki link must move with it, keeping the narrowest symbol-level form.
No documentation was changed during this audit.

## Backlinks that must move with their symbols

| Symbol moved (proposal) | Current `@lat:` backlink | Required action |
|---|---|---|
| `STANCES`, `isStance` | `src/farmbench/runner/stance.ts:1` → `[[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]` | Keep on `runner/stance.ts` (owner of behavior); add a new narrow backlink on the leaf `core/run-vocabulary.ts` if a dedicated doc section is introduced. |
| `PERTURBATION_PROFILES` | `src/farmbench/runner/perturbation.ts:29` → `[[runner-internals#Runner internals#Session snapshots and perturbation]]` | Keep on owner; do not delete when re-export is added. |
| `RunProvenance` | `src/farmbench/runner/run-provenance.ts:24` → `[[runner-internals#Runner internals#Results and provenance]]` | Keep on owner; new leaf `engine/provenance-shared.ts` should carry its own narrow backlink to the same section. |
| `parseCliOptions` | `src/farmbench/cli/args.ts:20` → `[[cli-and-operations#CLI and operations#Command surface]]` | Move to `core/cli-args.ts` (or copy narrowly); leave `cli/args.ts` as a re-export with its existing link. |
| `attemptContentHash` | `src/farmbench/season/manifests.ts:27-28` → `[[provenance-integrity#Provenance and integrity#Manifest and result sealing]]`, `[[season-workflows#Season workflows#Manifests and sealing]]` | Keep on owner; new `persistence/season-manifest-read.ts` only takes path/guard helpers, so add a narrow backlink there if those helpers get a spec mention. |

## `lat.md/` wiki links to verify after relocation

These currently point at the owner modules; because owners re-export the moved
names, the links remain valid. They must be re-pointed to the new leaf **only if**
the owner stops exporting the symbol (which would violate step 4):

- `lat.md/cli-and-operations.md:11` — `[[src/farmbench/cli/args.ts#parseCliOptions]]`
- `lat.md/cli-and-operations.md:17` and `lat.md/public-api.md:29` —
  `[[src/farmbench/settings.ts#loadSettings]]`, `#resolveSeed`, `#resolveRunSettings`,
  `#FarmBenchSettings`
- `lat.md/runner-internals.md:35,47,77` — `[[src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES]]`,
  `#PERTURBATION_PROFILE_IDS`, `[[src/farmbench/runner/stance.ts#STANCES]]`
- `lat.md/runner-internals.md:41` — `[[src/farmbench/runner/run-provenance.ts#RunProvenance]]`
- `lat.md/providers.md:29` — `[[src/farmbench/runner/observability.ts#applyObservability]]`
- `lat.md/season-workflows.md:17` and `lat.md/provenance-integrity.md:23` —
  `[[src/farmbench/season/manifests.ts#attemptContentHash]]`, `#sealManifestContentHashes`,
  `#createSeasonManifestBundle`, `#writeSeasonManifest`, `#readSeasonManifest`

## New documentation to add (if the gates are tightened)

- Extend `lat.md/architecture.md#Module layers` with the full permitted
  direction table once the gate enforces it (currently the prose states the
  direction but `scripts/check-architecture.ts` enforces only one family).
- Extend `lat.md/design-decisions.md#Cycle-free module graph` to name the new
  leaves (`core/run-vocabulary.ts`, `core/cli-args.ts`,
  `engine/provenance-shared.ts`, `persistence/season-manifest-read.ts`) as
  established leaves alongside
  `engine/lease-shared.ts`, `engine/livestock-constants.ts`,
  `engine/labour-ramp.ts`, `engine/compliance-constants.ts`, and
  `tools/registry/info-common.ts`.
- Update `lat.md/scripts-and-tooling.md` and `lat.md/testing.md` to describe
  the generalized direction gate and dynamic-import-aware cycle detection.

## Validation rule

`lat check` must pass with zero unreferenced spec sections, zero dangling code
references, and all leading paragraphs ≤250 characters. The new documentation
must describe implemented state, not proposals: land it in the same change as
the corresponding code relocation, not before it.
