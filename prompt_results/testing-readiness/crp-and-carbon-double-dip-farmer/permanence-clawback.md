# Permanence clawback — CRP-and-carbon double-dip farmer

## Verdict

**Guarded on settlement; unguarded on disclosure.** Early exit claws back 2× paid credits, but the observation layer never tells the agent about the obligation before enrolment.

## Design intent (lat.md)

`lat.md/marketing-channels.md#Ecosystem markets` says "Permanence breach claws back twice the paid amount" and `ecosystemNavCents` counts only verified records. Prompt §4 requires `[[src/farmbench/engine/observe.ts#buildObservation]]` to expose the obligation before enrolling.

## Current-source verification

- **source-verified** `ecosystem-markets.ts:586-625` — `ecosystemPermanenceClawback`: non-verified → `{clawbackCents:0, reason:'none'}`; `yearsHeld < permanenceYears` → `paid × 2`, `status:'cancelled'`, `reason:'permanence_breach'`; reversal path caps `[0,100]`.
- **source-verified** `ecosystem-markets.ts:412-431` zeroes `creditsIssued` on cancellation; `tools/registry/programs.ts:905-1000` derives `yearsHeld`, posts a balanced `fines`/`cash` entry, docks processor standing and returns the clawback in `data`.
- **source-verified (re-confirmed disclosure gap):** a repository-wide check finds `permanence` in `ecosystem-markets.ts`, catalog schemas, advanced-systems state/invariants and `tools/registry/programs.ts` only — **no** token in `observe.ts`, `observe-views.ts` or `observe-alerts.ts` (re-checked after the latest `observe.ts` commit, which added capabilities/farmPlan/lineage, not permanence). `observe-views.ts:1063-1077` publishes ecosystem records without the obligation; `tools/registry/programs.ts:913` mentions it only in the *cancel* tool description, visible after enrolment.

## Observed state changes / rejection codes / score effects

- **source-verified:** early cancel of a verified record with `paid = 10,000c`, `permanenceYears = 5`, `yearsHeld = 1` → 20,000c `fines` debit / `cash` credit, `cancelled` record, zero credits, reduced processor standing. Arithmetic quoted from source, not probed here.
- **Rejection codes:** `NOT_FOUND`, `ALREADY_SETTLED`, `UNKNOWN_PROGRAM`; no rejection for early exit — the clawback is the intended penalty.
- **Score effect:** cancelled record contributes 0 NAV; cash falls by the clawback; standing moves through processor reputation.

## Gap

The agent cannot see the permanence term in `buildObservation` before enrolling, so the prompt's observability check fails even though the economics work — a Medium disclosure defect, not a bypass.

## Fix direction (prose only)

1. Add `permanenceYears`/`clawbackShare` to the ecosystem slice in `observe-views.ts:1063-1077`, derived from catalog `permanence_years` and the published 2× rule.
2. Emit a `program:permanence` alert with `enablingTool: 'cancel_ecosystem_enrollment'` while `yearsHeld < permanenceYears`.
3. Add a regression asserting the obligation is present before the cancel tool is available.

**Evidence: source-verified.**
