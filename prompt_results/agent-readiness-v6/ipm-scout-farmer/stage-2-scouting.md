# Stage 2 — Scouting (IPM scout farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`scout_field` versus paid `scout_field_visit focus=pest|weed`: fees, owner hours, noise, record identity, freshness, zone scope, and which path writes advice consumed by the spray gate.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `scout_field` in field-work entries; `scout_field_visit:548` in info-economy entries. | source-verified |
| Reachable | Paid visit enforces cash/hour gates before creating a record. | source-verified |
| Executed | `createScoutingRecord:237` → `appendScoutingRecord:262` persists bounded history (`:617-628`). | source-verified |
| Effective | Records carry `treatment.treat`, `pressure`, focus and day; consumed by `sprayThresholdBlock:102`. | source-verified |
| Observable/recoverable | `get_scouting_history` reads persisted records; enabling tools on rejection. | source-verified |
| Settled/durable | Bounded history with unique ids; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Repeat visits append dated records; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `scout_field(fieldId, focus?)`, `scout_field_visit(fieldId, focus=pest|weed, ...)`.
- **Registration/availability:** `tools/registry/field-work.ts`; `tools/registry/info-economy.ts:548`; `TOOL_REGISTRY:579`.
- **Handler:** field-work/info-economy handlers.
- **Engine mutation:** `scouting.ts#createScoutingRecord:237`, `#appendScoutingRecord:262`; fee/hours charged once in the paid handler.
- **Scheduler/Night caller:** none for manual scouting.
- **Persisted state/invariants:** `field.scoutingHistory`; `assertStateInvariants:115`.
- **Observation/alert:** `get_scouting_history`, `buildObservation:2702`.
- **Ledger/NAV:** visit fee posts through `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/scouting.ts:237,262`; `src/farmbench/tools/registry/info-economy.ts:548,617,628`; `src/farmbench/tools/registry/field-work-resistance.ts:102`.

## Positive path
Run a paid pest visit; assert a persisted, dated record with advice consumed by the spray gate.

## Negative / guard path
Visit without cash/hours; assert rejection and no record. Guard gap M-40-3: focus is not used by the spray threshold gate.

## Findings raised in this stage
None (focus-scoping gap raised in stage 4 as M-40-3).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
