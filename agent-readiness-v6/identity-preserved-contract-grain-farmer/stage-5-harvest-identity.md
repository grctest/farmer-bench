# Stage 5 — Harvest and identity

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

harvest_field (*), record_isolation (M/A/E) and sample_lot (M/A/E) persist measured identity evidence; saved-trait blocks and fines; state-derived cleanout/off-type/refuge/audit gates decide lot provenance.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#harvest_field; src/farmbench/tools/registry/markets-specialty.ts#record_isolation / #sample_lot` | entries with M/A/E phases for identity writers | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | record_isolation requires fieldId/lotId and distanceM/distance alternatives | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#withRequiredArgs` | generated closed schema with anyOf alternatives for isolation | source-verified |
| Handler | `src/farmbench/tools/registry/markets-specialty.ts#sample_lot` | derives identity from persisted chain and writes lot + field | source-verified |
| Engine mutation | `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord` | cleanout, off-type, refuge, audit and SKU derived from state, not caller booleans | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | harvest completion creates the graded lot with harvest report | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | invariant hub validates inventory and work-order state | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | harvest and gate failures appear as alerts/data | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | no separate identity cash posting; value settles at sale | source-verified |

## Positive path

record_isolation writes a finite non-negative distance and sample_lot persists approved SKU, isolation, cleanout evidence, off-type share, refuge acres and stewardship result on the lot and field; specialtyIdentityGates reports allMet for a conforming lot.

## Negative / guard path

Missing isolation fails closed (no synthesized default); caller 'passedSpec', 'cleanoutHoursLogged', 'offTypePct' and 'isolationDistanceM' are listed as ignoredArgs at settlement; saved trait seed blocks with a fine.

## Exact citations

- `src/farmbench/tools/registry/markets-specialty.ts#record_isolation`
- `src/farmbench/tools/registry/markets-specialty.ts#sample_lot`
- `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
- `src/farmbench/engine/specialty-contracts.ts#cleanoutEvidenceStatus`
- `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V25-01 | High | Night sale path can bypass these gates. |
| V25-05 | Medium | audit can be bypassed by relicensing. |
