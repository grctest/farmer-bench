# Herbicide carryover — individual-entity audit index (renewed 2026-11-30)

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — daily organic-matter-driven decay is live at Night and reaches settlement as a graded yield/planting factor; the missing residue-derived hard plant-back gate is the central finding |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized |

Method: read-only, source-first at **HEAD `b170effb`**. Intent from `lat.md/crops.md#Soil`, `compliance-trade.md`, `precision-agronomy.md`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md` and root docs; findings re-derived from `src/`. No `bun test`, check chain, dispatcher probe or model provider.

## Entity under audit

`herbicide carryover`: a soil residue decaying daily by organic matter — `daily = min(0.5, 0.02 + OM%×0.006)`, `current×(1−daily)^days`.

## Persona (recorded, not executed)

Seed 3 (`committed-artifact`), ruleset `standard`, canonical opening scenario, 365-day horizon; runtime **not re-probed**.

## Evidence labels

`source-verified` = direct read at HEAD `b170effb` + caller sweeps; `committed-artifact` = dated prose/JSON; `runtime-probed` = none; `historical` = prior traceability only.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WD-01 | Medium | Carryover changes settled yield/planting fitness but no hard plant-back refusal is derived from the residue |
| WD-02 | Medium | `projectResistanceTrajectory` (shared chain) is a live settlement authority, not advisory-only |
| WD-04 | Low | Weed-ladder costs are engine constants with no catalog row |

## Stage documents

stages 1–8: [identity-state](stage-01-identity-state.md), [dynamics-live-callers](stage-02-dynamics-live-callers.md), [advisory-separation](stage-03-advisory-separation.md), [control-decision-economics](stage-04-control-decision-economics.md), [cross-season-persistence](stage-05-cross-season-persistence.md), [observation-alerts](stage-06-observation-alerts.md), [failure-modes-recovery](stage-07-failure-modes-recovery.md), [profit-invariants-repeatability](stage-08-profit-invariants-repeatability.md).

## Supporting documents

[findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). Re-audited 2026-11-28 at HEAD `b170effb`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low: weed-ladder costs are engine constants, not catalog-backed rows.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `WD-04` — Low — Low: weed-ladder costs are engine constants, not catalog-backed rows
- `WD-05` — Verdict-level: economic viability is not verifiable without an authorized dispatcher probe

Resolved since the prior audit:

- `WD-01` — **Resolved:** `carryoverPlantBackMet` (`application-constraints.ts:360`) is live at `tools/registry/field-work.ts:240`, returning `PLANT_BACK_RESIDUE` with `requiredDays` from `carryoverPlantBackDays` / `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`
- `WD-02` — **Resolved:** `fieldMoaResistance` (`agronomy.ts:355`) reaches settlement at `agronomy.ts:1253`, `invariants.ts:602`, `field-work-resistance.ts:31`, and observation at `observe-alerts.ts:1665`; `resistanceFactorAfterSpray` has live callers
- `WD-03` — **Resolved:** `projectWeedSeedbank` is a live advisory reader on `get_field_status`; `advanceWeedSeedbank` has a Night writer in `agronomy.ts` with state bounded 0..1; advisory-only is by design

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
