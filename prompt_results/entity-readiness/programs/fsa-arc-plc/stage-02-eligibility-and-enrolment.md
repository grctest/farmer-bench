# Stage 2 - Eligibility and enrolment (`arc_plc`)

The AGI ceiling, base-acre, election, acreage-report and conservation gates at
enrolment and at settlement. Evidence setup: seed 42, ruleset `standard`,
opening scenario "standard diversified farm", horizon 365 days; **no runtime
probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool/action | `apply_grant` (`domain: programs`, `action: apply`, `phase: M/A/E`) | `src/farmbench/tools/registry/programs.ts:499-512` | source-verified |
| Registration | exactly one entry; duplicate names rejected at registry construction | `registry/programs.ts:503`; `src/farmbench/tools/registry.ts:855` | source-verified |
| Availability predicate | phase-only; no `available`/`prerequisite` on `apply_grant` | `src/farmbench/tools/registry.ts#availableToolsForState` (`registry.ts:955-985`) | source-verified |
| Handler | ARC/PLC branch | `registry/programs.ts:1153-1398` | source-verified |
| Eligibility gate used at enrolment | `fsaEligibility` | `programs.ts#fsaEligibility` (`programs.ts:324-356`), called `registry/programs.ts:1240-1251` | source-verified |
| Centralised state-backed gate | `fsaEligibilityForState` (election day, timely report day, AGI, base acres, conservation) | `programs.ts#fsaEligibilityForState` (`programs.ts:1024-1059`) | source-verified |
| AGI figure | `taxLastFiled.incomeCents ?? cashCents`, clamped at 0 | `programs.ts:1051-1054`; `registry/programs.ts#fsaAdjustedGrossIncomeCents` (`:459-464`) | source-verified |
| Base acres | opening scenario only: corn 20, soybean 16, winter wheat 4 | `src/farmbench/engine/scenario.ts:788-791` | source-verified |
| Conservation gate | any `crp_planting` compliance violation | `programs.ts:1055-1058`; `registry/programs.ts:1248-1250` | source-verified |
| Rejected enrolment posts nothing | handler returns the input `state` unchanged with a reason list | `registry/programs.ts:1252-1270` | source-verified |
| Payment limit as an eligibility input | absent | `FsaEligibilityInput` (`programs.ts:315-321`) | source-verified |
| Signup-window election | targets next crop year; eligibility basis is the coming year's day-30/137 | `programs.ts#fsaProgramYearIndexFor` (`:136-144`); `registry/programs.ts:1237-1251` | source-verified |

## Trace

An agent in morning, afternoon or evening calls `apply_grant` with
`programId: "arc_plc"` and `answers: { election, crop, filedAcres? }`. The
handler:

1. Reads `answers` (`registry/programs.ts:1153-1156`) and requires
   `election` in {ARC, PLC} (`:1157-1165`).
2. Requires `crop` in a hard-coded {corn, soybean, winter_wheat} list
   (`:1166-1172`), even though base acres are state data and the calibrated
   reference table also covers oats (FA-05).
3. Computes the authoritative election deadline for the current day
   (`:1185-1205`); outside the signup window that is day 30, inside it day 345.
4. Builds `fsaEligibility` input (`:1226-1251`) and rejects ineligible
   applications (`:1252-1270`).
5. Checks stacking (`:1275-1288`), replaces the same-crop election and records
   `arc_plc:<kind>:<crop>` plus `fsa_election_day:<programYear>:<crop>:<day>`
   (`:1289-1301`), optionally files acreage (`:1302-1371`).

`fsaEligibility` produces one of five reasons: `MISSED_ENROLMENT`,
`MISSING_ACREAGE_REPORT`, `NO_BASE_ACRES`, `AGI_CEILING_EXCEEDED`,
`CONSERVATION_NONCOMPLIANCE`. `fsaEligibilityForState` feeds the same function
with persisted state, and is shared by `postFsaArcPlc` (`programs.ts:1530-1531`)
and `fsaPaymentReadout` (`fsa.ts:95`), so the enrolment and settlement gates
cannot drift apart.

The AGI value is a proxy: when no tax return is on record it is the cash
balance (`programs.ts:1051-1054`). The standard opening farm starts at
10,000,000c cash (`scenario.ts:83`, `:767`), well under the 90,000,000c
ceiling, so the opening gate passes; a cash-rich farm with no return could be
wrongly rejected (FA-07).

The payment limit is not consulted at enrolment. It is only applied inside the
payment helpers. So a rejected enrolment is caused by the AGI ceiling, not the
payment limit; the limit constrains what a successful enrolment can pay.

Rejection is non-destructive: the handler returns `state` itself, so no
election marker is written. The result code is generic, however:
`CONSERVATION_NONCOMPLIANCE` for conservation, `PROGRAM_CONFLICT` for every
other reason including an AGI-ceiling breach or a late acreage report
(`registry/programs.ts:1252-1257`, FA-08).

## Gate classification

- **Exposed: pass** - one entry, correct domain/phase, schema admits the election
  payload.
- **Reachable: pass with hidden state** - base acres and APH are seeded state,
  never settable or pre-election visible.
- **Executed: pass** - the real handler mutates state; the dispatcher re-checks
  invariants (`runner/dispatcher.ts:1531-1553`).
- **Effective: partial** - AGI, base-acre and conservation gates are live;
  the payment limit does not gate enrolment; the crop set is not state-derived.
- **Observable: partial** - the rejection lists reasons, but the result code
  conflates them.
