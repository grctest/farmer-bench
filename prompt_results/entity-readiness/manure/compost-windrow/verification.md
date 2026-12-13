# Verification - compost windrow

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
| `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` load `compost windrow` | Windrows are a separate bounded collection (`MAX_COMPOST_WINDROWS`), not a storage kind; the other two tables are keyed by waste duty and species. (M-06) |
| `manureStorageSafe`/`manureReconciliation` have no production callers | Both are live (alerts/spread freeboard; Night fill/daysToFull/alerts/status). |
| Turn/cure labour never charged or capacity-gated (M-07) | Cure labour is charged and the tool gates owner hours; turn labour is deferred and double-counted (MNP-CMP-02). |
| Power-continuity NAV bucket "neutral with no producer" (boilerplate) | Opt-in producer exists; default neutral; not credited here. |

## Evidence classes

- **source-verified:** all stage content.
- **committed-artifact:** test files, as dated evidence only.
- **runtime-probed:** none.
- **historical:** prior ids used only to mark resolved items.

## Stage verification

| Stage | Verdict | Basis |
|---|---|---|
| 1 Identity and registration | Fully functional | bounded record and constants; premise correction |
| 2 Daily generation and storage dynamics | Fully functional | Night cure and host fill live, mass reconciled |
| 3 Hauling, composting and land return | Partially functional | mass/ids/gates verified; schema and turn-labour gaps |
| 4 Compliance and deadlines | Fully functional | 3-turn/60-day gates, alerts with tools, MMP penalties live |
| 5 Application gates and setbacks | Fully functional | amendment path plus manure gates change soil and record violations |
| 6 Live path versus advisory | Fully functional | every named helper has a live caller |
| 7 Observation and alerts | Fully functional | turn-due/ready and MMP alerts |
| 8 Failure modes and recovery | Fully functional | specific, non-destructive, recoverable |
| 9 Profit, invariants and repeatability | Partially functional | mass reconciles; labour and schema gaps; economics not established |

## Limitations

- No executed run: no claim about dispatcher success, cash, labour totals or a seed's cure outcome. All figures are source constants.
- The `manage_manure` provider key list is derived from `registry.ts` narrowing logic plus the recorded table, not observed from a live provider.
- Compost nutrient value is not monetised, so no profitability figure is claimed.
