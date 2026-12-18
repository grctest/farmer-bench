# Findings and fixes — manure pit (`pit`)

Evidence class for every finding below: **source-verified** (current `src/`). No runtime probe, no `bun test`. Severity per prompt §6: Critical / High / Medium / Low.

## Summary

| Severity | Count | Open IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 1 | H-01 |
| Medium | 0 | — |
| Low | 1 | L-01 |

---

## H-01 (High) — Advertised winter-spread exemption has no in-run writer

**Where.** `src/farmbench/engine/manure-application.ts#manureVarianceActive` (`:182-192`) reads `state.extendedSystems.manureVariances` and matches `kind === 'emergency_dnr_variance'` with `issuedYearIndex === currentYear`. The state seam is declared at `manure-application.ts:166-173` and `manure-storage.ts:54,80-86`, and validated at `state/invariants-extra.ts:2983-3004`. Both live applicants consult it: `tools/registry/manure.ts#applyManure` (`:483-494`, and echoes a caller `emergencyDnrVariance` as ignored at `:479-482`) and `manure-storage.ts#applyFinishedCompost` (`:1072-1097`).

**Why it matters.** `lat.md/environmental-systems.md#Manure application` and the `apply_manure` tool description call the state-issued DNR variance the *sole* exemption from the snow-covered/frozen-ground ban for liquid CFO manure above 500 AU — exactly the profile a slurry `pit` feeds. A repository-wide search of `src/` finds **no assignment** to `manureVariances` (only the type declarations, the two readers and the invariant). No registered tool issues one, and no Night/scenario path seeds one. The capability is therefore dead in a 365-day agent run: a compliant agent cannot lift the 0.5 efficacy cut or clear the `manure_window` violation, while the tool description advertises the input. This is an advertised capability dead / materially misleading case (High), not a core-loop blocker because the ban is otherwise "free will with fines".

**Exact fix.** Add a state-issued writer plus a registered agent path:
1. In `src/farmbench/engine/manure-application.ts`, export `issueManureVariance(state: FarmState, clock: SimClock, id: string): FarmState` that appends `{ id, kind: 'emergency_dnr_variance', issuedYearIndex: clock.yearIndex, issuedDay: clock.day }` to `extendedSystems.manureVariances`, rejecting duplicate ids and out-of-year stamps (matching `state/invariants-extra.ts:2983-3004`).
2. In `src/farmbench/tools/registry/compliance.ts#file_report` invoke (near `:503-517`), add `report_type='manure_variance'` that verifies a regulator-evidence condition from persisted state, calls `issueManureVariance`, and returns `OK` with the variance id and an `enablingTool:'get_mmp_status'` reference on failure.
3. In `src/farmbench/engine/observe.ts#manureReadinessObservation` and `tools/registry/manure.ts` `applicationRules.winterSpread`, disclose `varianceActive` so the agent can see whether the exemption is in force.
4. Optionally seed a scenario variance through `scenario.ts` for campaign coverage, but do not rely on a caller boolean.

**Positive regression.** State with a current-year `emergency_dnr_variance` → `manureVarianceActive(state, yearIndex) === true`; `manureWinterSpreadAssessment({..., emergencyDnrVariance:true})` yields `prohibited:false`; `apply_manure`/`applyFinishedCompost` on a frozen, >500-AU liquid field leave efficacy at 1 and record no `manure_window` violation; the variance id is visible in observation.

**Negative regression.** With no persisted variance, passing `emergency_dnr_variance:true` (or `emergencyDnrVariance:true`) to `apply_manure` is echoed in `ignoredArgs`, efficacy is halved, a `manure_window` violation is recorded, and `manureVariances` remains absent; duplicate-id issuance is rejected and the state hash is unchanged.

---

## L-01 (Low) — `manage_manure` snake-case id aliases are unreachable through the exported schema

**Where.** `src/farmbench/tools/registry/manure-storage.ts#MANURE_ARG_SCHEMA` (`:36-48`) declares `type:'object', additionalProperties:false` with camelCase properties only (`facilityId`, `windrowId`, `fieldId`). The handler's `case 'register'`, `'haul'`, `'sell'`, `'pile'`, `'turn'` call `stringArgAny(input, 'facilityId', 'facility_id')` / `'windrowId','windrow_id'` / `'fieldId','field_id'` (`:186`, `:263`, `:305`, `:331`, `:345-346`). `field_id` is normalized by `TOOL_ARG_ALIASES` (`tools/registry-types.ts:276`), but `facility_id` and `windrow_id` are **not** in that table. `validationInputSchema = aliasExpandedSchema(inputSchema)` (`tools/registry.ts:416-432,873`) expands only table aliases, and `normalizeToolArgKeys` (`:354-378`) mirrors only table entries. Dispatcher validation (`runner/dispatcher.ts:1361-1381`) therefore rejects `facility_id`/`windrow_id` as additional properties before the handler runs, making those two fallbacks dead code and violating the Exposed gate's "schema admits every handler alias".

**Why it matters.** Low, localized schema/handler drift: canonical camelCase calls work, so this is not a core-loop blocker, but an agent following the handler's accepted spellings gets `VALIDATION_ERROR` with no state change.

**Exact fix.** Add `facility_id: { type:'string', minLength:1 }` and `windrow_id: { type:'string', minLength:1 }` to `MANURE_ARG_SCHEMA` (so both the exported and validation schemas admit them), and add `facility_id:'facilityId'`, `windrow_id:'windrowId'` to `TOOL_ARG_ALIASES` in `tools/registry-types.ts` so `normalizeToolArgKeys` mirrors them consistently with `field_id`. Alternatively, delete the dead fallbacks from `manure-storage.ts` if the aliases are intentionally unsupported; the fix must be applied consistently to both files.

**Positive regression.** `invokeTool('manage_manure', { action:'register', facility_id:'pit-a', kind:'pit', capacityKg:13000 })` validates and registers; `action:'status'` with no args still works; `action:'turn', windrow_id:'COMPOST-...'` validates and turns the windrow.

**Negative regression.** An unknown key (e.g., `facilityIdx`) is still rejected with `VALIDATION_ERROR` and an unchanged state hash; an explicit camelCase id still wins when both spellings are supplied.

---

## Resolved since prior audit

Prior report (historical) contained two Low findings; both are resolved in current source and are **not** re-reported as open:

- **Prior F-01 (cap drift):** `state/manure-invariants.ts:7-11,357-364` and `state/invariants-extra.ts:70-74,1397-1404` now import and assert the exported `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS`. **source-verified current.**
- **Prior F-02 (no days-to-full readout):** `tools/registry/manure-storage.ts:237` and `engine/observe.ts:3897` now publish `daysToFull` (plus fill/freeboard/condition/fine), computed at `manure-storage.ts:703-722`. **source-verified current.**

Dated corroboration: `CHANGELOG.md:151` records a processing/manure remediation pass (**committed-artifact**). It is not proof of current behavior; the two items above were re-derived from `src/` independently.
