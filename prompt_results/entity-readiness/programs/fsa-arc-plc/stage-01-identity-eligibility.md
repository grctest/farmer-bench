# Stages 1-2: Identity and terms, eligibility and enrolment

Entity `arc_plc`: an ARC/PLC election on FSA base acres. Eligibility gates are AGI ceiling, base acres, election, acreage report and conservation compliance; the payment limit caps the computed payment.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Public tool/action | `apply_grant` (`domain: programs`, `action: apply`, `phase: M/A/E`) | `src/farmbench/tools/registry/programs.ts:260-269` | source-verified |
| Election schema | `answers.election` ARC/PLC, `answers.crop`, optional `answers.filedAcres` | `src/farmbench/tools/registry/programs.ts:265`, `700-758` | source-verified |
| Registration | single entry `apply_grant` in `programsToolEntries`; unique names asserted at registry build | `src/farmbench/tools/registry/programs.ts:256`; `src/farmbench/tools/registry.ts:643-651` | source-verified |
| Availability predicate | phase `M/A/E` via `availableToolsForState`; no extra `available`/`prerequisite` on `apply_grant` | `src/farmbench/tools/registry.ts:747-776` | source-verified |
| Handler | `apply_grant` ARC/PLC branch | `src/farmbench/tools/registry/programs.ts:299`, `700-941` | source-verified |
| Engine mutation | pushes `arc_plc:<ARC|PLC>:<crop>`, `fsa_election_day:<year>:<crop>:<day>`, optional acreage keys | `src/farmbench/tools/registry/programs.ts:829-913` | source-verified |
| AGI ceiling | `FSA_AGI_CEILING_CENTS = 90_000_000` | `src/farmbench/engine/programs.ts:299`, `352-354` | source-verified |
| Payment limit | `FSA_PAYMENT_LIMIT_CENTS = 12_500_000` | `src/farmbench/engine/programs.ts:297`, `376`, `407` | source-verified |
| Base-acre factor | `FSA_BASE_ACRE_FACTOR_PCT = 85` | `src/farmbench/engine/programs.ts:305`, `386`, `417` | source-verified |
| Eligibility function | `fsaEligibility` | `src/farmbench/engine/programs.ts:327-359` | source-verified |
| State-backed eligibility | `fsaEligibilityForState` | `src/farmbench/engine/programs.ts:1027-1063` | source-verified |
| Rejected election posts nothing | returns `state` unchanged with `PROGRAM_CONFLICT`/`CONSERVATION_NONCOMPLIANCE` | `src/farmbench/tools/registry/programs.ts:792-810` | source-verified |

## Trace
An agent in morning/afternoon/evening calls `apply_grant` with `programId: "arc_plc"` and `answers.election`, `answers.crop`. The handler validates the crop against `corn|soybean|winter_wheat` (`registry/programs.ts:709-715`), computes the authoritative election deadline with `fsaElectionDeadlineFor` (`728-731`), then applies `fsaEligibility` (`780-791`). On eligibility failure it returns the unchanged state with a reason list (`792-810`); on success it writes the election key and a recorded election day.

`fsaEligibility` checks `MISSED_ENROLMENT`, `MISSING_ACREAGE_REPORT`, `NO_BASE_ACRES`, `AGI_CEILING_EXCEEDED` and `CONSERVATION_NONCOMPLIANCE`. The AGI figure is `taxLastFiled.incomeCents ?? cashCents` (`programs.ts:1055-1058`, `registry/programs.ts:216-221`). Base acres come only from the opening scenario (`engine/scenario.ts:789`: corn 20, soybean 16, winter_wheat 4) - there is no tool to set base acres.

The payment limit is **not** an eligibility reason: it is only applied as a cap inside `arcPaymentCents`/`plcPaymentCents`. So it constrains the payment, not enrolment, contrary to the prompt's "gate enrolment" phrasing.

## Gate classification
- Exposed: **pass** (one entry, correct phase/domain, schema admits `programId`/`answers`).
- Reachable: **pass** for the standard opening scenario (base acres seeded); hidden precondition: base acres are state-only and not settable by the agent.
- Executed: **pass** (validation and state mutation are in the real handler).
- Effective: **partial** (see payment-limit finding).
