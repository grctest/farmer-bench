# Audit pack — manure stockpile (`stockpile`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: M-04 — No field-scout read of facility fill/days-to-full [Medium]; M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]; M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct [Low]

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

`stockpile` is a live, priced facility: 8,000¢ overflow fine (smallest band), 0.4¢/kg capacity rate (cheapest), `MAX_MANURE_FACILITIES = 12`, live Night fill via `finance-system.ts:147`, MMP/waste duties, setback/winter gates on field spread, hauling/compost/land return and NAV basis. The dated "dead helper", "dual generation authority", "condition never decays", "MMP filing needs facility list" and "construction-review notice has no tool" claims are resolved. Residual: no field-scout read (M-04), hardcoded invariant caps (M-05), stale prompt identity premise (M-06).

## Economic results

Not established. All amounts state-derived and source-verified; no fixed-seed run re-probed.

## Persona / frame

AI agent responsible for `stockpile` in a 365-day season: registers it, tracks mass/due dates, hauls/treats on time, returns nutrients, verifies penalties and costs. Seed/ruleset/horizon not probed.

## Entity identity

`stockpile` (Manure stockpile) in `MANURE_STORAGE_KINDS`, with setback/winter spread rules and the shared manure-storage seam.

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

- **M-04 [Medium]** — No field-scout read of facility fill/days-to-full.
- **M-05 [Low]** — `assertManureStorageState` hardcodes 12/12/24.
- **M-06 [Low]** — Prompt identity premise is stale: facility, species and duty tables are distinct.

## Now-fixed items

- FIXED: Night path live; guardrail helpers live; single herd-authoritative generation.
- FIXED: Facility condition decays nightly; MMP filing invariant relaxed.
- FIXED: Construction-review codes map to `file_report`; setbacks/winter gates live.

## Trace convention

`TOOL_REGISTRY` → `tools/registry/manure-storage.ts#manureStorageToolEntries` → `engine/manure-storage.ts` → `finance-system.ts` Night → `compliance.ts#sweepMmpDeadlines` → `observe.ts`/`manureAlerts` → `ledger.ts` → `scoring.ts#computeNav` → `assertStateInvariants`.
