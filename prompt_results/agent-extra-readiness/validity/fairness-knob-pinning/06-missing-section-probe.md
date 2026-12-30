# 06 — Missing-section probe

## Question

Drop one evidence section and check whether publication fails closed.

## Probe

`probes/probe-fairness-gate.seed1.ts` calls `evaluateValidityGates` / `validityReleaseReport` with a seed-1 V1 fixture, then removes one thing at a time.

## Observed results

| Variant | V1 result |
|---|---|
| `v1` section present and consistent, matching verifiers | `pass: true` |
| `v1` section omitted (`{ stanceSeparability }` only) | `pass: false`, evidence `"required evidence was not supplied"` |
| `observability` knob null | `pass: false`, `runKnobsPinned=false` |
| `verifyFairness` verifier missing | `pass: false`, `fairness=verifier missing` |
| all verifiers missing (`{}`) | `pass: false`, `commitmentVerified=false; fairness=verifier missing` |

`validityReleaseReport(v1OnlyEvidence, v1Verifiers)`:

```
{
  "publishable": false,
  "failedGates": ["V2","V3","V4","V5","V6","V7","V8","V9","V13"],
  "passedGates": ["V1"]
}
```

Removing an optional evidence section produces a failing gate, not a warning: `src/farmbench/validity/gates.ts#evaluateValidityGates` (line 566) always evaluates V1–V9 and V13, substituting `missing()` for an absent section, and `validityReleaseReport` (line 702) requires `isStrictReleaseProfile(passedIds)` (all 13 ids present and passing).

## What works

- Fail-closed behaviour for missing sections, missing verifiers and null knobs is real and runtime-verified.
- The strict profile is not satisfied by a partial evidence object.

## What is broken or missing

- The probe also shows the inverse gap: while a *missing* pin fails closed, a *present but empty* pin does not (see 04/05). The gate cannot distinguish "evil-empty" from "pinned".
- The error string for a missing section is generic (`required evidence was not supplied`); it does not name the missing V1 fields.

## Fixes

- Distinguish missing from empty: require non-empty strings for every pin hash and name the offending field in `evidence`.
- Return a per-knob reason in the V1 failure text (mirroring `mismatches=…`).

## Status

- Evidence class: `runtime-probed` (seed 1)
- Outcome: fail-closed confirmed on absence; empty-pin bypass recorded in 04/05

