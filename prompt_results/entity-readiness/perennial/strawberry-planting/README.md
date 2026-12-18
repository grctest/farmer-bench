# Strawberry planting block — FarmBench individual-entity readiness audit

**Prompt:** `prompts/plan-prompt/perennial-05-strawberry-planting.md`
**Entity:** the `strawberry` perennial block (Strawberry planting; 400 chill hours; dormancy 340–60; thinning 90–150; bearing at 1 year; 600,000¢/acre establishment; 14,000 lb/acre at 110¢/lb; `FAST_BEARING_PERENNIAL_PROVISIONAL` yield/price).
**Audit mode:** source-first, current codebase, **no runtime probe**.

## Persona record (declared, not executed)

| Field | Value |
|---|---|
| Seed | `1` (fixed, declared for source-derived arithmetic only) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical opening (`F-001`, 40 acres) |
| Horizon | 365 days / 1 scored crop year |
| Provider / LLM API | none invoked |
| Dispatcher fixed-seed probe | **skipped** — no operator authorization; runtime behavior **not re-probed** |

Every material claim below is labelled **source-verified** (current file/symbol read), **source-derived arithmetic** (re-computation from published constants, not a run result), **committed-artifact** (a dated file, not proof of today's behavior), or **historical** (prior report, lead only).

## Overall verdict

**Partially functional.**

- **Technical support — supported.** The full in-year loop is present in current source: catalog exclusion, establishment with one ledger posting and a NAV structure, training-system yield/cost factors, bounded once-per-year prune/thin, a one-year bearing gate that allows an in-year harvest, grade-minted `FRUIT-<fieldId>-<year>` lot, caller-proof book-value sale behind `lienSaleGuard`, actionable prune/thin alerts, and removal at structure resale. Tools are registered once, provider-visible, phase `M/A/E` (status/profile reads phase `*`), and dispatched through `validateToolArgs`/`normalizeToolArgKeys` to live handlers. No money-mint path was found in the primary sale.
- **Economic viability — not established.** Strawberry yield and price are explicitly `FAST_BEARING_PERENNIAL_PROVISIONAL` with a provenance `tolerancePct: 50` that is applied as a 50% value haircut. Source-derived arithmetic gives a marginal, grade- and noise-sensitive in-year net; no fixed-seed run was executed and no profitability claim is made. The provisional marker is carried to the harvested lot and to sale (resolved), **but not to `get_perennial_status`**, which publishes a gross catalog realizable value roughly 2.5× the haircut-and-grade-adjusted settlement value (PS-01, High).

## Findings at a glance

| ID | Severity | Title |
|---|---|---|
| PS-01 | High | `get_perennial_status` / `perennialPaybackAlerts` publish gross catalog realizable value with no provisional haircut, no grade/quality factor and no provisional marker |
| PS-02 | Medium | NAV `structures` bucket is carried at full-condition basis while `removeBlock` credits condition-scaled resale; the haircut is disclosed only in the removal result |
| PS-03 | Medium | Refused fruit-lot disposal through `donate` / `process_value_added_batch` bypasses `lienSaleGuard` that the primary and forced-sale outlets apply |
| PS-04 | Low | `sell_perennial_fruit` has no hand-written schema and no required `lotId`/`lot_id` alternative; an empty call validates and returns `NO_SUCH_LOT` |
| PS-05 | Low | `chillHours: 400` is an inert profile field: no lifecycle consumer and no `get_perennial_profiles` disclosure |

Counts: **Critical 0 · High 1 · Medium 2 · Low 2**.

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, catalog exclusion and discovery | [stage-01-identity.md](stage-01-identity.md) | fully functional |
| 2 | Establishment and block creation | [stage-02-establishment.md](stage-02-establishment.md) | fully functional |
| 3 | Training system and crop load | [stage-03-training-crop-load.md](stage-03-training-crop-load.md) | fully functional |
| 4 | Dormant pruning and annual work | [stage-04-pruning.md](stage-04-pruning.md) | fully functional |
| 5 | Multi-year maturation and bearing gate | [stage-05-bearing-gate.md](stage-05-bearing-gate.md) | fully functional (in-year) |
| 6 | Yield factor mechanics | [stage-06-yield-factor.md](stage-06-yield-factor.md) | fully functional |
| 7 | Harvest and grade | [stage-07-harvest-grade.md](stage-07-harvest-grade.md) | fully functional |
| 8 | Sale and outlet gates | [stage-08-sale-outlets.md](stage-08-sale-outlets.md) | partially functional (PS-03, PS-04) |
| 9 | NAV, value and removal | [stage-09-nav-removal.md](stage-09-nav-removal.md) | partially functional (PS-02) |
| 10 | Alerts and observation | [stage-10-alerts.md](stage-10-alerts.md) | partially functional (PS-01, PS-05) |
| 11 | Failure modes and recovery | [stage-11-failures.md](stage-11-failures.md) | fully functional |
| 12 | Profit, invariants and repeatability | [stage-12-profit-repeat.md](stage-12-profit-repeat.md) | not verifiable (provisional; source-derived only) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md) · [stages.md](stages.md) (legacy index)

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.strawberry` (lines 183–198): 400 chill hours, dormant 340–60, thin 90–150, `bearingAgeYears: 1`, `biennialStrength: 0.05`, `targetCropLoadPct: 75`, 600,000¢/ac establishment, 12,000¢/ac prune, 18,000¢/ac thin, 14,000 lb/ac at bearing, 110¢/lb.
- `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL` (206–213); registered at `src/farmbench/catalog/provisional.ts:892` and `src/farmbench/catalog/source-register.ts:1424` with `tolerancePct: 50`.
- `src/farmbench/catalog/schemas.ts#CROP_IDS` (44–62) excludes `strawberry`; `isCatalogCropId` (92–94) is the closed annual-path guard.

## Resolved since prior audit

See [findings-and-fixes.md — Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit). ST-F1/F2, ST-F3 and ST-F4 are confirmed resolved in current source and are **not** re-reported as open. The "salvage is age-based" documentation claim is likewise corrected; its residual NAV/salvage basis question is PS-02.
