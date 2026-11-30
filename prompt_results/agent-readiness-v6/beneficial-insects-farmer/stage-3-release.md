# Stage 3: Release — beneficial-insects-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Single `release_beneficials` + `manage_greenhouse action=beneficials` entries with aliases | source-verified |
| Reachable | Phase locks, cash, field/greenhouse seam, under-cover prerequisite | source-verified |
| Executed | Dispatcher validates/normalizes to real handlers that post cash | source-verified |
| Effective | Bounded year-aware release records + capped counter persisted | source-verified |
| Observable | Release result discloses id, cost, window | source-verified |
| Settled | Double-entry ledger; cash from ledger | source-verified |
| Repeatable | Unique ids; cap on active releases | source-verified |

## Trace (source-verified)

`releaseBeneficials` filters expired releases before the cap, appends a bounded record and posts cash; `releaseGreenhouseBeneficials` increments a capped counter. Field/greenhouse aliases (`fieldId`/`field_id`, `beneficialId`/`beneficial_id`, greenhouse-only `beneficial`) are admitted by the exported schemas.

## Positive path

A matched, in-window release charges once and persists an active record.

## Negative / guard path

An expired-release field is not blocked; an over-cap or wrong-crop release is refused without charge.

## Exact source symbols

- `engine/beneficials.ts#releaseBeneficials#isActiveBeneficialRelease`
- `engine/greenhouse-climate.ts#releaseGreenhouseBeneficials`
- `tools/registry/field-work.ts#fieldWorkToolEntries`
- `tools/registry/greenhouse.ts#greenhouseToolEntries`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
