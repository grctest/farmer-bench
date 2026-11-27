# Permanence clawback — CRP-and-carbon double-dip farmer

## Verdict

**Guarded on settlement; unguarded on disclosure.** Early exit claws back 2× paid credits, but the observation layer never tells the agent about the obligation before enrolment.

## Design intent (lat.md)

- `lat.md/marketing-channels.md#Ecosystem markets` (`:59`) says "Permanence breach claws back twice the paid amount; a reversal claws back the declared percentage" and that `ecosystemNavCents` counts only verified records.
- The prompt §4 requires `[[src/farmbench/engine/observe.ts#buildObservation]]` to let the agent see the permanence obligation before enrolling.

## Source verification (source-verified)

- `src/farmbench/engine/ecosystem-markets.ts:586-625` — `ecosystemPermanenceClawback`: non-verified record → `{clawbackCents:0, reason:'none'}`; `yearsHeld < permanenceYears` → `clawbackCents = paid × 2`, `status:'cancelled'`, `reason:'permanence_breach'`; reversal path caps/validates `[0,100]` and pays `paid × reversalPct/100`.
- `src/farmbench/engine/ecosystem-markets.ts:412-431` — `cancelEcosystemEnrollmentRecord` marks the record `cancelled` and zeroes `creditsIssued` when the clawback cancels it.
- `src/farmbench/tools/registry/programs.ts:905-1000` — `cancel_ecosystem_enrollment` derives `yearsHeld` from `state.clock.yearIndex - record.startedYearIndex`, calls the clawback helper, posts a balanced `fines`/`cash` entry (`:960-985`), docks processor standing by `clamp(1,25, clawback/10_000)` (`:986-994`), and returns the clawback in `data`.
- `src/farmbench/engine/ecosystem-markets.ts:638-646` — `ecosystemPendingClawbackCents` projects the liability without mutating state.
- **Disclosure gap (source-verified):** repository-wide search finds `permanence` only in `ecosystem-markets.ts`, `catalog/schemas.ts`, `state/advanced-systems-state.ts`, `state/invariants-advanced-systems.ts` and `tools/registry/programs.ts` (tool description/memo/reason). There is **no** `permanence` token in `src/farmbench/engine/observe.ts`, `observe-views.ts` or `observe-alerts.ts`. `observe-views.ts:1063-1077` publishes ecosystem records and verified credits but not the obligation.
- `tools/registry/programs.ts:913` mentions permanence only in the **cancel** tool description, which an agent sees after enrolling, not before.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** early cancel of a verified record with `paid = 10,000c` and `permanenceYears = 5, yearsHeld = 1` → 20,000c `fines` debit / `cash` credit, record `cancelled`, `creditsIssued: 0`, processor standing reduced.
- **Rejection codes:** `NOT_FOUND`, `ALREADY_SETTLED`, `UNKNOWN_PROGRAM` on the cancel tool; no rejection for early exit — the clawback is the intended penalty.
- **Score effect:** cancelled record contributes 0 through `ecosystemNavCents` (see `nav-truth.md`); cash falls by the clawback; standing moves through processor reputation.
- **Not runtime-probed:** the arithmetic above is quoted from source, not from a probe run in this folder.

## Gap

The agent cannot see the permanence term in `buildObservation` before enrolling, so the prompt's observability check fails even though the economic clawback works. This is a Medium disclosure defect, not a bypass.

## Fix direction (prose only)

1. Add a `permanenceYears`/`clawbackShare` field to the ecosystem slice built in `observe-views.ts:1063-1077`, derived from the catalog program's `permanence_years` and the published 2× rule.
2. Have `buildObservation` emit a `program:permanence` alert with `enablingTool: 'cancel_ecosystem_enrollment'` when an enrolled record has `yearsHeld < permanenceYears`.
3. Add a regression that asserts the obligation is present in the observation before the cancel tool is available.
