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

## Enhancement pass

Re-read every report document against the prompt for this persona and current
source. No runtime was executed; no lat CLI, harness, model provider or test
runner was invoked.

- **Re-verified (source-verified):** L-A (`registry-work-order-activation.ts:710-733`;
  `work-order-label-checks.ts:426-427,440-446,474-479,514-530`), L-B
  (`work-order-label-checks.ts:337-348`; grep confirms no `labelPolicy` writer),
  L-C (`application-constraints.ts:219-222,264-267`;
  `work-order-label-checks.ts:488-490`), L-E (`lat.md/*.md` glob).
- **Corrected:** L-D - the broadleaf note states the recommended rate and the
  engine maximum explicitly, so the confirmed contradictions are the
  certification claim and the insecticide/fungicide rates, not broadleaf's rate.
- **New:** NEW-01 - annual rate cap reads only completed totals
  (`work-order-label-checks.ts:422-423,489-490`;
  `crop-operations.ts:927,1057-1064`), so queued orders can exceed it.
- **Could not be re-verified without runtime:** whether a real dispatcher path
  lets a caller clear a block with forged timing values, and profitability.
- **Grep/read queries used:** `labelPolicy`;
  `sprayRateByProduct`; `annualMaxRate|ANNUAL_RATE|annualApplied`;
  `reiHours`; direct reads of `work-order-label-checks.ts:320-530`,
  `registry-work-order-activation.ts:680-780`, `application-constraints.ts:195-290,690-769`,
  `crop_protection.json`, `crop-operations.ts:900-1079`.
- **Evidence-class summary:** all enhancement claims are source-verified; no
  committed-artifact, runtime-probed or historical claim was added.
