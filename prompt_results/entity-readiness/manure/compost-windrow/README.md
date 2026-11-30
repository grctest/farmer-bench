# Audit pack — compost windrow (`compost windrow`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: M-07 — Compost turn/cure labour is recorded but never charged or capacity-gated [Medium]; M-04 — No field-scout read of windrow/facility state [Medium]; M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]; M-06 — Prompt identity premise is stale: windrows are not a storage kind [Low]

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

Compost windrows are a live valorization path: `buildCompostPile`/`turnCompost`/`applyFinishedCompost` move feedstock mass into `soil-amendments.ts#applySoilAmendment`, with `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55`, `MAX_COMPOST_WINDROWS = 12`, Night cure and owner-hour stamps, and state-derived setback/winter gates. The dated "winter gate uses calendar-only rule" and "guardrail helpers dead" claims are resolved. Residual: compost turn/cure labour is recorded but never charged or capacity-gated in the `manage_manure` handler (M-07), no field-scout read (M-04), hardcoded invariant caps (M-05), and stale prompt identity premise (M-06).

## Economic results

Not established. Mass shrink, labour hours and nutrient value are state-derived and source-verified; no fixed-seed run re-probed.

## Persona / frame

AI agent responsible for `compost windrow` in a 365-day season: registers feedstock, turns/cures on time, applies finished compost to land, verifies penalties and costs. Seed/ruleset/horizon not probed.

## Entity identity

`compost windrow` (Compost windrow) — a bounded record in `extendedSystems.manureStorage.windrows`, distinct from the pit/lagoon/stockpile facility kinds.

## Stage index

- [Stage 01 — Identity and registration](stage-01-identity-registration.md)
- [Stage 02 — Daily generation and storage](stage-02-daily-generation-storage.md)
- [Stage 03 — Hauling, composting and land return](stage-03-hauling-composting-land-return.md)
- [Stage 04 — Compliance and deadlines](stage-04-compliance-deadlines.md)
- [Stage 05 — Application gates and setbacks](stage-05-application-gates-setbacks.md)
- [Stage 06 — Live path versus advisory](stage-06-live-path-advisory.md)
- [Stage 07 — Observation and alerts](stage-07-observation-alerts.md)
- [Stage 08 — Failure modes and recovery](stage-08-failure-modes-recovery.md)
- [Stage 09 — Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **M-07 [Medium]** — Compost turn/cure labour is recorded but never charged or owner-hour-gated by `manage_manure`.
- **M-04 [Medium]** — No field-scout read of windrow/facility state.
- **M-05 [Low]** — `assertManureStorageState` hardcodes 12/12/24.
- **M-06 [Low]** — Prompt identity premise is stale: windrows are not a `MANURE_STORAGE_KINDS` entry.

## Now-fixed items

- FIXED: Winter gate uses calibrated assessment with state-issued variance, not a calendar-only rule.
- FIXED: Guardrail helpers live; Night path live; single generation authority.
- FIXED: Facility condition decays nightly; MMP filing invariant relaxed; notices map to `file_report`.

## Trace convention

`TOOL_REGISTRY` → `tools/registry/manure-storage.ts#manureStorageToolEntries` (`manage_manure` pile/turn/apply actions) → `engine/manure-storage.ts` → `finance-system.ts` Night cure → `soil-amendments.ts#applySoilAmendment` → `ledger.ts` → `scoring.ts#computeNav` → `assertStateInvariants`.
