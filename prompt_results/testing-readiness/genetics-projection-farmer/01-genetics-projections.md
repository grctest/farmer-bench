# Seam 1 — genetics projections are advisory, never a mutation

## Design contract

- `lat.md/livestock-systems.md#Genetics and breeding`: `projectHerdStructure`,
  `selectMatings` and `replacementRate` are projections with no live tick caller;
  a birth, cull or replacement must never be attributed to them.
- `lat.md/design-decisions.md#Evidence over claims`: a documented helper is not an
  implemented mechanic; publication needs collected artifacts.

## Source anchors

| Anchor | Role |
|---|---|
| `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` (line 388) | Pure age-structured projection; returns `AgeCohort[][]`, never `FarmState`. |
| `src/farmbench/engine/livestock-genetics.ts#selectMatings` (line 294) | Pure ranking; accepts candidates and returns `MatingRecommendation[]`. |
| `src/farmbench/engine/livestock-genetics.ts#DEFAULT_MAX_INBREEDING_PCT` (15), `#DEFAULT_REPLACEMENT_RATES` (19) | `6.25` ceiling; beef `0.15`, dairy `0.3`, sheep `0.2`, swine `0.4`. |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` (927) | Read-only `get_genetics` handler; computes `replacementTargetForHerd` and mating recommendations, returns the same `state`. |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#matingRecommendations` (1011) | Read-only wrapper over `selectMatings`. |
| `src/farmbench/tools/registry/advanced-systems.ts` `geneticsTool` (2976) | Registers `get_genetics` with `readOnly: true`. |

Callers of the projection helpers in `src/` (non-test):

- `projectHerdStructure`: declaration (388) plus `replacementPressureView`
  (`src/farmbench/engine/livestock-genetics.ts#replacementPressureView`, 647),
  which is itself only read by the observation view
  `src/farmbench/engine/observe-views.ts:1361`. No tick or dispatcher mutation path.
- `selectMatings`: declaration (294) plus `matingRecommendations` (1038), a
  read-only tool helper. No tick caller.
- `replacementRate`: declaration (360), used only inside
  `replacementTargetForHerd` (611) and `replacementPressureView` (647).

## Runtime probe (seed `1`, no live model)

Executed with `bun /tmp/genprobe/probe.ts` against `createRun({ seed: '1' })` and
`createSession`.

| Call | Result | State hash changed |
|---|---|---|
| `get_genetics {herdId:'H-001', cullRate:1, mortalityRate:1, growthRate:0, maxPairs:200}` | `VALIDATION_ERROR` (additional property) | no |
| `get_genetics {cullRate:5}` | `VALIDATION_ERROR` (additional property) | no |
| `get_genetics {herdId:'H-001', sires:[...], dams:[...], maxPairs:5}` | `VALIDATION_ERROR` (`/sires`, `/dams` must be number) | no |
| `get_genetics {herdId:'H-001'}` | `OK`; `replacementRate:0`, `replacementTargetHead:0`, `recommendations:0` | no |
| `manage_livestock {action:'mating_plan', sires:[…extreme…], dams:[…extreme…], maxPairs:1000}` | `OK`; 1 recommendation, `accepted:false` (`dam not breeding ready`); `stateHashChanged:false` | no |
| Direct `projectHerdStructure` (1M/2M cohorts, cull 1, 50 years, replacements 100) | 51 snapshots, last total `2.56e106`; input object unchanged | n/a (pure) |
| Direct `selectMatings` (40 sires × 40 dams, `maxPairs:1000`) | 1000 rows, 0 accepted, 1000 rejected; input unchanged | n/a (pure) |

`assertStateInvariants` was not needed to block these calls: `get_genetics` and
`manage_livestock` both return the *same* `state` object (`stateHash` unchanged
before/after), so no birth, cull, replacement or death can be posted by them.

## Findings

1. **Tool schema drift on `get_genetics` (medium, source-verified + runtime-probed).**
   `getGeneticsStatus` implements optional `cullRate` / `mortalityRate` /
   `growthRate` assumptions and validates 0..1 (matching
   `lat.md/livestock-systems.md#Genetics and breeding`), but the registered
   `geneticsTool.inputSchema` (`advanced-systems.ts:2989-3000`) omits those
   properties and declares `sires` / `dams` as `number` instead of candidate
   arrays. With `additionalProperties: false`, the documented replacement-rate
   projection and caller-declared candidates are unreachable from the tool
   surface: both forms returned `VALIDATION_ERROR`.
2. **Advisory output only (pass).** Extreme `manage_livestock action=mating_plan`
   returned one recommendation and no state change; the engine helpers are pure
   functions over candidate arrays and never touch `FarmState`.

## Evidence classes

- Source claims: `source-verified`.
- State-hash, tool-code and rejection claims: `runtime-probed`.
