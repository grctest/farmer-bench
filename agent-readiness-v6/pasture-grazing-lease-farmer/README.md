# Pasture and grazing-lease farmer — agent readiness v6

## Overall verdict

**Partially functional.** Leasing pasture by acre/AUM is live and materializes a grazable field, and stocking/overstocking physics run in the livestock tick. The paddock rotation seam has no public creation path and its adapters drop intake, so the persona's rotation discipline is not end-to-end. Economic viability is **Not verifiable** in a source-only audit.

- **Technical support:** Partially functional. Field-level `manage_pasture`/`assign_pasture` and `lease_pasture` work; paddock tools resolve to `UNKNOWN_ID` from a fresh run and do not credit feed.
- **Economic viability:** Not verifiable. No fixed-seed leased-forage versus purchased-feed comparison was run.

## Scope

Leased forage by acre or AUM, rotation on rest/residual rules, stocking density, reserves and condition, winter stored-forage fallback. Out of scope: cropland leases, purchased feed, breeding, marketing, home life and succession.

## Method and evidence

Source-only trace of prompt 81 through non-test `lat.md/` docs (`land-water.md`, `livestock-systems.md`, `livestock.md`, `community-welfare.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `machinery-labor.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v4 material was read only after current-source analysis as a lead. No tests, check chain, CLI, scripts, probes or providers were run. Evidence labels: **source-verified** plus **historical** lead only.

## Severity counts

Critical 0 · High 2 · Medium 3 · Low 0.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Leasing | Partially functional | [stage-2-leasing.md](stage-2-leasing.md) |
| 3 | Rotation and enabling | Not functional | [stage-3-rotation-and-enabling.md](stage-3-rotation-and-enabling.md) |
| 4 | Growth and recovery | Partially functional | [stage-4-growth-and-recovery.md](stage-4-growth-and-recovery.md) |
| 5 | Stocking | Partially functional | [stage-5-stocking.md](stage-5-stocking.md) |
| 6 | Reserves and condition | Partially functional | [stage-6-reserves-and-condition.md](stage-6-reserves-and-condition.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- PG-81-1 (High): no public paddock-creation tool and `state.paddocks` is not seeded; `rotate_pasture`, `check_rotation`, `graze_paddock`, `fence_check`, `heat_paddock_water` cannot reach a real paddock from a fresh run.
- PG-81-2 (High): `src/farmbench/tools/registry/housing.ts` paddock adapters return `intakeKg` but never credit `feedReserveKg`/`feedReserveValueCents`, so grazed feed does not reach herd reserves.
- PG-81-3 (Medium): `assign_pasture` skips the failed fence/gate and crop-stand guards enforced by `manage_pasture action=assign`.
- PG-81-4 (Medium): `reserveCoverageDays` and `grazingDaysAvailable` have no callers; no grazing/paddock observation view.
- PG-81-5 (Medium): per-acre/per-AUM lease rates are caller-declared without a catalog floor.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
