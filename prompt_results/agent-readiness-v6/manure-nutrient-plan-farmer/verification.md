# Verification — manure-nutrient-plan farmer (52)

## Constraints honoured
- No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers used. Tools used: read/glob/grep/lat_locate/write only.
- Writes only under `prompt_results/agent-readiness-v6/manure-nutrient-plan-farmer/`. No source/tests/catalogs/lat.md/prompts modified.
- Runtime **not re-probed**: no dispatcher probe was run (no operator authorization in prompt flow); all runtime-success language is avoided. Source-derived arithmetic is used only for impossibility (annual due year, snow threshold, freight@0).

## Documents read
- Full prompt 52 (82 lines) including §6 deliverables and post-remediation notes.
- Root `README.md`, `CHANGELOG.md`.
- §1 lat list: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` read in full; `lat.md/environmental-systems.md` (Manure management/application/storage sections) read directly; `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` **absent** at top level (glob: no files; `lat_locate` returned no sections for Manure/Herd-work queries — recorded as doc-availability gap, not treated as evidence). `plans/`/`deferred/` not read per prompt.
- Source traced by read/grep (symbols verified to exist): registry assembly + `availableToolsForState/providerVisibleTools/exportToolSchemas` (`tools/registry.ts`), dispatcher validate/normalize (`runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`), compliance/manure/manure-storage/herd-work registries, `manure-management/manure-application/manure-storage/compliance/finance-system/finance/lending-night/soil-amendments/scoring/state invariants-extra/observe-alerts` engines.

## Call-graph spot checks (live caller =/= helper exists)
- `sweepMmpDeadlines` ← `settlementSweepsNight` ← `createFinanceSystem` ✓; `advanceManureStorageNight` ← `createFinanceSystem` ✓ (order verified).
- `manureStorageAnimalUnits` ← status + compost winter ✓; `mmpCadenceStatus` ← status only (no Night caller) — MF-D.
- `applyFinishedCompost` → `applySoilAmendment` ✓; `drawManureFromStorage` ← apply/haul/pile/Night ✓; `postEvasionFine`-analogue n/a.
- `manureAlerts` ← tool status + `observe-views.ts` ✓.

## Evidence classification
All stage claims source-verified unless marked committed-artifact (README reference profits) or historical (MF-IDs from prompt notes, re-verified where stated). No claim is runtime-probed.

## Not verified (explicit)
- No 365-day run, seed-1 profitability, NAV magnitudes, schema parity at runtime (`exportToolSchemas` output not executed), or invariant survival across ticks — proposed regressions in findings-and-fixes.md are **unrun**.
- `lat check`/tests deliberately not run per operator constraints; findings may interact with golden hashes if fixes land.
