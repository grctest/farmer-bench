# 89 — Rotation-planner farmer audit

## Verdict

**Partially functional**

- **Technical support: Partially functional.** Tight-rotation penalties are
  live and priced on the whole-field path (daily quality in agronomy +
  continuous-corn ceiling at harvest), and field/zone history is observable
  before planting. But acceptance is advisory by default — and absent on the
  zone planting path (R-01, High, still open as narrowed below); the zone
  harvest path drops the continuous-corn ceiling (R-02, High, narrowed);
  `record_crop_plan` drops `amend` (R-03); and the diversity index has no live
  settlement caller (R-04).
- **Economic viability: Not verifiable (source-only).** Directional penalty
  arithmetic is source-verified, but no diverse-vs-tight fixed-seed
  counterfactual was run. The committed scripted reference is unprofitable on
  seeds 1–3 (`README.md:3`, committed-artifact) and does not establish this
  persona's profitability in either direction.

## Evidence basis

Full prompt §§1–6; §1 `lat.md/` list enumerated by glob (59 direct files,
tests/cache excluded), focus files read directly (`land-water.md` Crop
history and rotation in full, `crops.md`, `crop-operations.md`,
`spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `finance*.md`,
`scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-plumbing.md` leads);
root `README.md`/`CHANGELOG.md` read. `lat locate` returned no sections for
sample queries; direct reads substituted (see `verification.md`).
Trace: registry → schemas → availability → validate/normalize → invoke →
handler → engine → scheduler/Night (agronomy tick) → observation →
ledger/NAV → invariants, grep-verifying every named helper's callers.
**Runtime not re-probed** (no shell/tests/scripts/providers). Claims labelled
source-verified (SV), source-derived arithmetic, committed-artifact, historical.
Seed 1 / single ruleset / default opening / 365 days appear only in proposals.

## Index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Functional (history visible, paginated) |
| 2 Planning | `02-planning.md` | Partial (assumption-only budgets; R-03 amend drop) |
| 3 Acceptance | `03-acceptance.md` | Partial (R-01: advisory/opt-in only) |
| 4 Diversity | `04-diversity.md` | Not functional as a mechanic (R-04: readout/proxy only) |
| 5 Penalties | `05-penalties.md` | Partial (whole-field live; R-02 zone ceiling, R-05 double-count) |
| 6 Amendment | `06-amendment.md` | Partial (R-03; whole-farm amend works) |
| 7 Profit | `07-profit.md` | Not verifiable source-only |
| Rankings/fixes | `findings-and-fixes.md` | R-01…R-06 with exact fixes + +/- regressions |
| Method record | `verification.md` | — |

## Prior-note reconciliation (source-first)

- Prompt footer R-01 ("`rotationAcceptance` never refuses a planting"):
  **confirmed for the default and zone paths, narrowed for whole-field** —
  `createPlantingWorkOrder` refuses only when the caller opts into
  `rotationPolicy/strict` (`registry-work-order-planting.ts:1285-1312`).
- Prompt footer R-02 ("live harvest call drops the continuous-corn ceiling"):
  **whole-field path is now fixed** — `crop-completion-harvest.ts:597-602`
  passes `{fieldHistory, cropId}` to `harvestedYield`. The drop survives in
  `harvestZone` (`crop-zones.ts:1059-1069`). Reported as narrowed, not as the
  original whole-field defect.
- Prompt footer R-05 partial closure ("`zonedRotationPenaltyFactor` now has a
  live caller at agronomy"): confirmed live (`agronomy.ts:1988`, ex-1507);
  `plantingRotationQuality` remains caller-less. The residual live-path issue
  is double-counting (R-05 here), not deadness — not a re-report of the
  resolved half.
