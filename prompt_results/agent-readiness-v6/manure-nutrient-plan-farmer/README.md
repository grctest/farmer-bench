# Manure / nutrient-plan farmer — audit index (52)

- Prompt: `prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md`
- Method: source-first trace `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys (runner/dispatcher.ts:1362-1363) → invokeTool → handler → engine → Night (finance-system/lending-night/labor-system) → observation → ledger/NAV → invariants`. No bash, tests, lint, typecheck, lat check, scripts, or providers were run (operator constraints). Runtime is **not re-probed**; every material claim is labelled.
- Evidence classes: **source-verified** (read in current source), **committed-artifact** (README/CHANGELOG/reference prose), **historical** (prompt "post-remediation notes" / prior finding IDs MF-01/03/04/06/07), **runtime-probed**: none.
- Baseline assumed for persona narration only: seed 1, single ruleset (`README.md:13`), 365-day horizon. Not executed.

## Verdicts (separate)

- **Overall: Partially functional** (source-verified defects/impossibilities; runtime success not claimed).
- **Technical support: Partially functional** — orientation, filing, storage-Night, application, haul/compost, and deadline sweeps are all wired to live callers, but haul freight is caller-set, construction review is self-attested, filed AU capacity diverges from effective AU, compost is re-charged as a purchased amendment, and the 4-year P-index/soil cadence is displayed but never enforced or cleared.
- **Economic viability: Not established** — source arithmetic shows a viable-looking loop only if `distanceKm=0` (freight 0) and spreading labour stays unmodelled (handler explicitly returns `laborMachineryAndSpreadingCost: 'not_modeled'`). Generic reference profitability in `README.md:3` (scripted driver **unprofitable** seeds 1–3 as committed) does not prove this persona. Annual MMP fee/penalty cannot fall due inside a first 365-day horizon filed in year 0 (see stage 6).

## Stage index

1. [1-orientation.md](1-orientation.md) — `get_mmp_status`, `get_manure_applications`, `manage_manure status`, `get_field_status`
2. [2-plan-and-fees.md](2-plan-and-fees.md) — `file_report mmp*`, `record_construction_review`, `get_nmp_status`
3. [3-storage.md](3-storage.md) — `manage_manure register/status`, `advanceManureStorageNight`
4. [4-application.md](4-application.md) — `apply_manure`
5. [5-haul-and-compost.md](5-haul-and-compost.md) — `manage_manure haul/sell/pile/turn/apply`, `sell_bulk_lot`
6. [6-deadlines.md](6-deadlines.md) — `sweepMmpDeadlines` in `settlementSweepsNight`
7. [7-profit.md](7-profit.md) — NAV/ledger reconciliation, repeat cycle, year boundary

Plus [findings-and-fixes.md](findings-and-fixes.md) (severity-ranked, exact fix + +/- regression per finding) and [verification.md](verification.md).

## Top findings (detail in findings-and-fixes.md)

- **High MF-A** — Haul freight is caller-controlled: `distanceKm` defaults to 0 and `freightCostCents(0, loads)=0`, so export revenue is gross, not freight-derived.
- **High MF-B** — `record_construction_review` is pure self-attestation (any non-negative `yearIndex`, no AU/fee/evidence check); one call permanently satisfies `constructionReviewPassed`, and the overdue notice points at `file_report`, not this tool.
- **Medium MF-C** — Filing persists design-only `animalUnitCapacity`; Night fee/penalty/construction checks re-read that filed number, while status/initial-fee quote use effective AU (max of design, storage, live herd). Herd-only MMPs are under-priced in Night.
- **Medium MF-E** — `applyFinishedCompost` re-charges on-farm compost through `applySoilAmendment` catalog cash price per acre, then also applies direct nutrients.
- **Medium MF-D/MF-H** — P-index/soil cadence is status-only and never cleared; unknown `file_report report_type` returns `OK penaltyCents:0` with no record.

## Resolved-since-prior-audit check (prompt notes, re-verified in source)

- MF-04 overflow re-charge: **resolved** — `manureOverflowMarks` episode markers in `advanceManureStorageNight` (stage 3).
- MF-06 AU threshold reachable via storage: **resolved** — `manureStorageAnimalUnits` feeds `manureManagementStatus` (stage 1/3), with the MF-C filed-capacity caveat.
- MF-07 compost via `applySoilAmendment`: **resolved as routing**, but see MF-E double-charge.
- MF-01 cadence status: **partially** — `mmpCadenceStatus` now populates `annualUpdateCadence`, yet Night enforces only annual fee + construction review.
- MF-03 generic filing fallback: **mostly dead code now** — the named-requirement branch returns first, so the caller-`daysLate` penalty branch is unreachable for known ids; unknown ids silently succeed (MF-H).
