# Stage 2 — Zone commit and rollback

## Verdict

**Partially functional.** The writer is atomic and rejection codes are specific and non-destructive,
but the commit discards previously persisted per-zone soil and per-zone `priorCropHistory`
(F-01, F-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Samples → bounded zones | `field-zones.ts#buildFieldZonesFromSamples` | source-verified | equal-acre quantile split via `buildManagementZones`; last zone absorbs the acreage remainder; yield potential clamped 0..200 |
| Plan → validated zones | `field-zones.ts#buildFieldZonesFromPlan` | source-verified | maps plan specs, then calls `assertFieldZones('planned-field', …)` |
| Single atomic writer | `field-zones.ts#createFieldZones` | source-verified | requires exactly one of `samples`/`plan`; throws before returning; writes `zones`, `zoneSoils`, `zoneHistories` together |
| Commit confirmation | `field-zones.ts#describeFieldZones` | source-verified | reader disagreement throws `TypeError` |
| Persisted per-zone soil | `field-zones.ts#createFieldZones` | source-verified | writes `zoneSoils[zone.id] = { ...field.soil }` — a copy of the field mean |
| Persisted per-zone history | `field-history.ts#withFieldZoneHistories` | source-verified | `createFieldZones` preserves existing `zoneHistories` via `zoneHistoryContributionsFromZones(field.zones)` |
| Rejection codes | `advanced-systems.ts#parseZoneDefinitions` | source-verified | `VALIDATION_ERROR` (count, plan id, slope, yieldPotential, maxZones), `INVALID_ACRES` (acres over field + tolerance), `UNKNOWN_CROP` |
| Non-destructive failure | `advanced-systems.ts#defineManagementZonesTool.invoke` | source-verified | `try { createFieldZones } catch → zoneDefinitionRefusal(state, …)` returns the original `state` |
| Field unchanged on failure | `field-zones.ts#createFieldZones` | source-verified | no mutation until the returned `FarmState` is constructed |
| Facade boundary | `facade.ts#applyFieldZones` | source-verified | public helper (tests only); runs `assertStateInvariants`, `assertNoCatalogReferences`, `assertDomainCapabilities` |

## End-to-end trace

- **Public tool / action / schema** — `define_management_zones` (action `define_zones`),
  `inputSchema` as in stage 1 (`plan` 1..6, `samples` ≥1, `maxZones`).
- **Registration and availability predicate** — order 115.5, `phase: '*'`, no prerequisite, admitted
  by `availableToolsForState` in every phase and every state.
- **Handler** — `parseZoneDefinitions` pre-validates the caller arguments before any engine write.
  It sums plan acres in integer thousandths so float drift cannot cross `ZONE_ACRES_TOLERANCE`,
  and requires plan ids to be ordinal `Z-01..Z-06`.
- **Engine mutation** — `createFieldZones(state, fieldId, input)` returns a new `FarmState` only
  after: both builders succeed; `assertFieldZones` passes; `describeFieldZones` agrees on the
  zone count; `zoneHistories` are mirrored; `zoneSoils` are initialized.
- **Scheduler / Night caller** — none; no nightly recompute of zone layout.
- **Persisted state and invariants** — `field.zones`, `field.zoneSoils`, `field.zoneHistories`.
  `assertStateInvariants` → `assertRealismContracts` and `assertHistoryAndGradedLots` re-validate
  the committed shape on the next Night close and on snapshot reads.
- **Observation / alert** — the tool returns `{ fieldId, zoneCount, headlandAcres, zones }`;
  refusals are returned as a specific `code` plus `reason` and `enablingTool`.
- **Ledger / NAV settlement** — none at commit time.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass — validation, atomic write and rollback are all in the handler/engine path |
| Effective | partial — the committed layout changes future zone plantings, but previous zone soils and `priorCropHistory` are discarded |
| Observable | pass (specific refusal codes; `describeFieldZones` readback) |
| Settled / durable | pass (`zones`/`zoneSoils`/`zoneHistories` survive ticks and invariants) |
| Repeatable / economical | not re-probed |

## Findings

- **F-01** (High) — `createFieldZones` resets every `zoneSoils[zone.id]` to `{ ...field.soil }`; a
  re-plan erases zone soil differences produced by prior zone lime/fertilizer/irrigation commits.
- **F-03** (Medium) — `createFieldZones` preserves `zoneHistories` but rebuilds the `zones[]`
  objects without `priorCropHistory`, which is the field `rotationPenaltyForZone` reads.

