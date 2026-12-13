# Stage 3 — Call translation

Does `translatePerturbedCall` restore the canonical tool name and every argument field name
exactly?

## Tool name

Yes for the current registry: `canonicalToolName` strips the profile suffix when the name
ends with it and is longer than it, otherwise leaves it (`runner/perturbation.ts:132-141`).
`translatePerturbedCall` returns `{ name: canonicalToolName(call.name, id), args }`
(`perturbation.ts:199-204`). Unknown names are deliberately preserved so the dispatcher can
return `UNKNOWN_TOOL` (doc comment at `perturbation.ts:180-183`).

Residual risk: the inverse is ambiguous if a canonical tool name itself ends in `_v2`
(stripping would corrupt it) or if a model calls an already-aliased name twice
(`foo_v2_v2`). No current registry tool ends in `_v2`, so this is latent.

## Argument field names

**No profile renames argument field names**, so "restore every field name" is vacuous:

- `renamed` changes tool names only (`PERTURBATION_PROFILES.renamed`,
  `perturbation.ts:47-55`).
- `reordered` reverses argument *order* on the way out (`reverseKeys`,
  `perturbation.ts:190-195`) - which is semantically a no-op for JSON objects - and
  reverses schema property order for display (`reorderSchemaProperties`,
  `perturbation.ts:308-319`).
- `units` changes area *values*: `displayAreaFields` converts ten acre keys for display
  (`perturbation.ts:282-297`), while `translateMetricAreas` on the way back converts only
  `area_hectares`/`areaHectares` unless `unitsHint` is true (`perturbation.ts:150-177`).

## The units asymmetry (finding)

The live caller passes no `unitsHint`: `translatePerturbedCall(call, options.perturbation)`
(`providers/session.ts:959-961`; play at `runner/play.ts:224`). Therefore the `unitsHint`
branch that would reverse-convert every `AREA_KEYS` value (`perturbation.ts:167-175`) is
unreachable: no caller in `src` or `tests` passes `true` (source scan).

Consequence: the model sees `totalAcres`, `baseAcres`, `zoneAcres`, ... in hectares but if
it submits the displayed number under the same key, it is interpreted as acres (2.47× too
large). The prompt only instructs "submit areas in acres ... using the existing acres
argument name" (`perturbation.ts:224-227`), which relies on the agent performing the
conversion and fails for every other accepted area key.

## Fix

Either pass `unitsHint: true` for the `units` profile (round-tripping every displayed area key), or restrict `displayAreaFields` to the single `acres` key the translation accepts. Add a property test: for every `AREA_KEYS` entry, `translate(display(value)) ≈ value`.

**Runtime not re-probed.**
