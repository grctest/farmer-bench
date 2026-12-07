# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified (source-verified)

- The label table has exactly one engine entry per catalog crop-protection SKU (5/5) and `get_crop_protection_label` publishes it.
- `spray_field` is registered once and routes to `createSprayWorkOrder`.
- Creation performs per-zone and whole-field legal-mirror blocks, then records every non-blocking cut.
- Activation re-runs the whole-field block check with a caller-only legal context (L-A).
- `strictLabelPolicy` returns strict by default with no writer of `runConfig.labelPolicy` (L-B).
- Rate fields are unit-misnamed (L-C).
- REI closure and supervisor-override consequence are wired at activation.

## What was not verified

- No runtime behavior at all: no dispatcher probe, no `bun test`, no check chain, no model provider, no lat CLI.
- Profitability, NAV, or a 365-day terminal state.
- The economic effect of gated vs ungated passes in cash.
- Full scheduler/Night trace for every spray consequence (only source wiring inspected).

## Search queries used

- `labelPolicy` (include `*.ts`, path `src/farmbench`)
- `checkZoneSprayBlocks|checkStandardSprayBlocks|applySprayLabelChecks`
- `get_crop_protection_label|spray_field|scout_field`
- `herbicide-broadleaf|insecticide-generic|...` against the crop-protection catalog
- `export function (sprayCoverageEfficacy|applySprayDriftComplaints|reiEntryOutcome)`
- `export function (driftComplaintRisk|recordNeighbourComplaint|driftDepositionFactor|driftSetbackDistanceM)`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage facts |
| committed-artifact | none used |
| runtime-probed | 0 |
| historical | prior findings treated as leads only |

## Limits

A source-only audit can establish a defect or an impossibility; it cannot prove a dispatcher path succeeds or that the persona is profitable. Economic viability is therefore reported as not verifiable.
