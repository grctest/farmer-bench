# Verification - manure pit

## Batch rules observed

- Only `/workspace/farmer-bench` was read; only the target folder and `_rerun/completed.log` were written.
- No permission request; no interactive input.
- No test suite, check chain, `lat check`, dispatcher probe or model provider was run. Runtime behaviour is **not re-probed**.
- Source, tests, catalogs, configuration and `lat.md/` were not modified.
- The older run in the target was replaced.
- No EIO occurred on the paths read.

## What was read

- Design docs: `lat.md/environmental-systems.md`, `crops.md`, `land-water.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`; `CHANGELOG.md`.
- Source: `engine/manure-storage.ts`, `manure-management.ts`, `waste-system.ts`, `manure-application.ts`, `soil-amendments.ts`, `compliance.ts`, `finance-system.ts`, `finance/structure-wear-night.ts`, `finance/lending-night.ts`, `observe.ts`, `observe-views.ts`, `scoring-nav-helpers.ts`, `state/manure-invariants.ts`, `calibrated-livestock.ts`, `tools/registry/manure.ts`, `tools/registry/manure-storage.ts`, `tools/registry/operations.ts`, `tools/registry/compliance.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry.ts`.
- Tests as artifacts only (not run).

## Prompt statement vs current source (drift notes)

| Prompt statement | Current source |
|---|---|
| `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` all load `pit` | Distinct authorities; only `MANURE_STORAGE_KINDS` is per storage kind. `WASTE_DUTY_REGULATIONS` is keyed by waste duty (one `manure_storage` row); `MANURE_PROFILE_BANDS` by species. (M-06) |
| `waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` have no production callers | Both are called: `manureStorageSafe` by `manureAlerts` and the spread freeboard check; `manureReconciliation` by the Night fill, `daysToFull`, `manureAlerts` and the status tool. |
| Power-continuity NAV bucket "neutral with no producer" (shared boilerplate) | Opt-in producer exists; default neutral; not credited here. |

## Evidence classes

- **source-verified:** all stage content.
- **committed-artifact:** test files, as dated evidence only.
- **runtime-probed:** none.
- **historical:** prior ids used only to mark resolved items.

## Stage verification

| Stage | Verdict | Basis |
|---|---|---|
| 1 Identity and registration | Fully functional | kind/cost/cap tables, registration postings, state-derived reads |
| 2 Daily generation and storage dynamics | Fully functional | Night caller live, capacity and fine applied, mass invariant, year persistence |
| 3 Hauling, composting and land return | Partially functional | mass draws and gates verified; provider schema and turn-labour gaps |
| 4 Compliance and deadlines | Fully functional | 500 AU/25,000c/15c-per-AU, Night penalty, alert with `file_report` |
| 5 Application gates and setbacks | Fully functional | setbacks/winter/frozen/rain gates change soil and record violations |
| 6 Live path versus advisory | Fully functional | every named helper has a live caller |
| 7 Observation and alerts | Fully functional | alerts, MMP block, status tools |
| 8 Failure modes and recovery | Fully functional | specific, non-destructive, recoverable |
| 9 Profit, invariants and repeatability | Partially functional | costs reconcile; overflow under-priced; no seed run |

## Limitations

- No executed run: no claim about dispatcher success, actual cash, or a seed's nutrient outcome. All amounts are source constants.
- The provider key list for `manage_manure` is derived from `registry.ts` logic (`mutationToolArgKeys` over the description) plus the recorded key table; it was not observed from a live provider handshake.
- Spreader capacity and application machinery cost are explicitly unmodelled by the tool.
