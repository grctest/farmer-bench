# Audit pack — manure pit (`pit`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: M-04 — No field-scout read of facility fill/days-to-full [Medium]; M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]; M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct [Low]

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

`pit` is a live, priced facility: `MANURE_STORAGE_KINDS.pit` carries the 12,000¢ overflow fine, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit = 1.2`, `MAX_MANURE_FACILITIES = 12` bounds records, and `manage_manure` exposes registration/status. `advanceManureStorageNight` is live via `finance-system.ts:147`, fills from the single herd-authoritative pool (`herdManureKg` delta), charges overflow once with a notice, draws down synchronized applications, cures compost, and persists the balance. MMP threshold/fees, waste duties, setbacks and winter gates are live. The dated "dead helper" and "dual generation authority" claims are resolved. Residual gaps are the absent field-scout read (M-04), hardcoded invariant caps (M-05) and stale prompt identity premise (M-06).

## Economic results

Not established. Facility cost, overflow fine and NAV basis are state-derived and source-verified; no fixed-seed 365-day run was re-probed.

## Persona / frame

AI agent playing a 365-day season responsible for `pit`: registers it, tracks mass/due dates, hauls or treats on time, returns nutrients to land, checks penalties and costs. Facility is priced state. Seed/ruleset/horizon not probed.

## Entity identity

`pit` (Manure pit) in `MANURE_STORAGE_KINDS`, with MMP/waste duties and the shared manure-storage seam.

## Stage index

- [Stage 01 — Identity and registration](stage-01-identity-and-registration.md)
- [Stage 02 — Daily generation and storage dynamics](stage-02-daily-generation-and-storage-dynamics.md)
- [Stage 03 — Hauling, composting and land return](stage-03-hauling-composting-and-land-return.md)
- [Stage 04 — Compliance and deadlines](stage-04-compliance-and-deadlines.md)
- [Stage 05 — Application gates and setbacks](stage-05-application-gates-and-setbacks.md)
- [Stage 06 — Live path versus advisory](stage-06-live-path-versus-advisory.md)
- [Stage 07 — Observation and alerts](stage-07-observation-and-alerts.md)
- [Stage 08 — Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
- [Stage 09 — Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **M-04 [Medium]** — No field-scout read of facility fill/days-to-full; `manage_manure action:status` is the sole facility surface.
- **M-05 [Low]** — `assertManureStorageState` hardcodes 12/12/24 instead of named cap constants.
- **M-06 [Low]** — Prompt identity premise is stale: facility, species and duty tables are distinct.

## Now-fixed items

- FIXED: `advanceManureStorageNight` live in `finance-system.ts:147`; both guardrail helpers have production callers.
- FIXED: Single herd-authoritative generation; status labels both estimators explicitly.
- FIXED: Facility condition now decays nightly (`finance/household-night.ts:44-47`).
- FIXED: MMP filing invariant no longer requires a non-empty facility list.
- FIXED: Construction-review notices map to `file_report`; setbacks/winter gates are live.

## Trace convention

`TOOL_REGISTRY` → `tools/registry/manure-storage.ts#manureStorageToolEntries` (`manage_manure`) → `engine/manure-storage.ts` handlers → `finance-system.ts` Night → `observe.ts`/`manureAlerts` → `ledger.ts` → `scoring.ts#computeNav` → `assertStateInvariants`.
