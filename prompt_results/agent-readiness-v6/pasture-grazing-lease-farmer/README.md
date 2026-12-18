# Pasture and grazing-lease farmer — agent readiness audit (v6)

Source-first audit of FarmBench for one narrow strategy: **a grass renter** whose
edge is leased forage — taking pasture by the acre or AUM, rotating grazing
within rest and residual rules, and converting grass into herd condition without
owning the ground. The question is whether that grazing-lease tech tree works
end-to-end through the public tool surface over one 365-day season. Cropland
leases, purchased feed, TMR, breeding, health programmes and marketing are out of
scope except where a grazing decision directly moves them.

## Evidence parameters

| Parameter | Value |
| --- | --- |
| Seed | `3` (declared v6 persona-counterfactual fallback seed; **no run executed**) |
| Ruleset | `realism_v1` (forced by `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Phase clock | 4 phases/day (`M/A/E/N`, then `R`); available grazing/lease tools are `M/A/E` |
| Provider | none invoked |
| Dispatcher probe | **skipped** — no fixed-seed public-dispatcher probe authorized |

Every material claim below is labelled **source-verified**, **committed-artifact**,
**runtime-probed** (none in this report), or **historical**. Source-derived
arithmetic can establish a defect or an impossibility; it cannot establish that a
dispatcher path succeeds at runtime. No `bun test`, check chain, live model or
dispatcher probe was run, and no source, test, catalog, config or `lat.md/` file
was modified.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** The leased-grass loop is present and wired:
  `lease_pasture` materializes a lease/parcel/field and seeds standing forage;
  `manage_pasture action=assign|status`, `assign_pasture`, `establish_paddock`,
  `check_rotation`, `graze_paddock` and `rotate_pasture` are registered,
  provider-visible and reachable; Night paddock rest/regrowth and lease-rent
  settlement run; observation discloses rest, fence, water, residual, parasite,
  stocking and lease obligations; ledger and NAV post once. Seven source-verified
  defects (one High, four Medium, two Low) degrade the loop, chiefly around
  intake/density accounting, lease-input disclosure, a hard paddock cap and
  rent/installment handling.
- **Economic viability: not verifiable (source-only).** No 365-day run was made,
  so neither profitability nor loss is claimed. The technical defects are
  reported separately from any profitability claim; neither generic reference
  profitability nor one seed is treated as proof of this persona.

This is a source-only audit. It establishes defects and wired paths; it does
**not** claim that any dispatcher path succeeds at runtime.

## Stage verdicts

| # | Stage | Verdict | Anchor document |
| --- | --- | --- | --- |
| 1 | Orientation | Fully functional | [01-orientation.md](01-orientation.md) |
| 2 | Leasing | Partially functional | [02-leasing.md](02-leasing.md) |
| 3 | Rotation and enabling | Partially functional | [03-rotation-and-enabling.md](03-rotation-and-enabling.md) |
| 4 | Growth and recovery | Fully functional | [04-growth-and-recovery.md](04-growth-and-recovery.md) |
| 5 | Stocking | Partially functional | [05-stocking.md](05-stocking.md) |
| 6 | Reserves and condition | Fully functional | [06-reserves-and-condition.md](06-reserves-and-condition.md) |
| 7 | Profit and repeatability | Not verifiable (source-only) | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) |

## Findings summary

Full detail, exact fixes and positive/negative regressions are in
[findings-and-fixes.md](findings-and-fixes.md).

| ID | Severity | Carried / new | One-line |
| --- | --- | --- | --- |
| PG-01 | Medium | Carried F1 | `pastureIntake` debits fields sequentially and stops once demand is met, while stocking density aggregates every grazeable pasture field |
| PG-02 | Medium | Carried F2 | `lease_pasture` always returns an empty `ignoredArgs` although it clamps caller rates and overrides caller acres with the bound field's acres |
| PG-03 | Medium | Carried F3 | The 65th paddock is refused with `RECORD_CAP_EXCEEDED` and there is no public paddock removal/recovery path |
| PG-04 | Medium | New | Unbound `lease_pasture` writes an empty `parcelId` because `stringArgAny` returns `''`, making the `??` fallback dead |
| PG-05 | High | New | A mid-season grazing lease's day-1 installment is never posted, yet treated as paid by NAV and `get_lease_status` |
| PG-06 | Low | New | `validatePastureAssignment` refuses on any failed infrastructure kind, not just fence/gate as documented |
| PG-07 | Low | New | `graze_paddock` silently clamps a caller `days` value above 7 without echoing it in `ignoredArgs` |

Severity counts: **Critical 0, High 1, Medium 4, Low 2** (total 7).

## Resolved since prior audit

The prompt's re-audit note records **no finding resolved** ("None confirmed"):
all three carried items (F1, F2, F3) were re-verified against current source and
are still open. They are reported here as PG-01, PG-02 and PG-03 at their current
symbol owners. PG-04–PG-07 are newly derived from current source, not
re-reported historical items. Nothing was silently dropped or marked resolved.

## Method and constraints

- Source-first: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `normalizeToolArgKeys`/`validateToolArgs` →
  `invokeTool` → handler → engine mutation → Night/scheduler → observation →
  ledger/NAV → invariants, then a caller search for every named helper.
- Design docs read: the non-test Markdown files directly under `lat.md/`, plus
  root `README.md` and `CHANGELOG.md`, with special attention to `land-water.md`,
  `livestock-systems.md`, `livestock.md`, `community-welfare.md`,
  `nutrient-herd-detail.md`, `environmental-systems.md`, `machinery-labor.md`,
  `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `validity-evidence.md`,
  `lat.md/lat.md` and `lat.md/provenance-integrity.md`. `plans/` and `deferred/`
  were not read.
- Not run, by operator constraint: `bun test`, the full check chain, a live model
  provider, or a fixed-seed dispatcher probe. Runtime behavior was **not**
  re-probed; all conclusions are static file/symbol evidence.
- Committed artifacts (e.g. `src/farmbench/tools/input-schema-fallbacks.json`)
  are treated as dated evidence only; the live schema-generation path was
  re-derived in source (see [verification.md](verification.md)).

## Deliverables

- `README.md` (this index)
- `01-orientation.md` … `07-profit-and-repeatability.md` (one document per
  section-3 stage)
- `findings-and-fixes.md`
- `verification.md`
