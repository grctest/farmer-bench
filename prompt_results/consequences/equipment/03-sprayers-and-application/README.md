# Consequence audit — sprayers and application

Scope: `sprayer_self_propelled`, `sprayer_pull_60ft`; product, crop, worker,
water, neighbour and finance systems only as coupling paths.

## Run identity

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd,
baseline, standard, pragmatist, 365 days (730 for carryover). **Runtime not
re-probed.**

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional**.

Enhancement pass: 3 findings re-derived - 1 confirmed, 0 corrected, 2
invalidated (FB-EQ03-02 and FB-EQ03-03: the resistance helpers and label anchors
are present in `application-constraints.ts`), 0 new. Runtime was not re-probed.

Technical support: label constraints, sprayer hygiene (registration, per-machine
and per-field residue/contamination, changeover refusal, residue refusal
threshold), calibration over-application with once-keyed waste posting, drift
setback/deposition helpers, work-window gates, REI entry outcome, fire and spill
settlement all exist with live callers or exports. Both sprayers are in the
catalog; `sprayer_pull_60ft` is in the opening fleet, `sprayer_self_propelled` is
purchase-only (T3, 35-day lead).

Economic result: hygiene is **opt-in**. Residue is only recorded for a
registered sprayer (`recordSprayResidue` no-ops otherwise,
`sprayer-hygiene.ts:229-250`), so unless registration is enforced before
spraying, the changeover/refusal gates cannot fire for an unregistered unit
(FB-EQ03-01). The resistance-accrual helpers named by the prompt are present and
live in `application-constraints.ts` (`resistanceStampAfterPass`,
`crossFieldResistanceUplift`, `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`).

## Files

`gate-01…10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Caveats

- Label/resistance helpers now live in
  `src/farmbench/engine/spatial-nutrients-spray-health.ts` (imported at lines
  17-25), not only `application-constraints.ts` as the prompt implies.
- Drift/neighbour/water economic consequences were not re-probed.
