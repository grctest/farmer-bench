# Stage 6 - Live path versus advisory (`arc_plc`)

Which FSA/CRP helpers are actually wired into production, and which are
advisory or dead. Evidence setup: seed 42, ruleset `standard`, opening scenario
"standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Helper | Production caller | Exact source symbol | Evidence class |
|---|---|---|---|
| `postFsaArcPlc` | Yes - Night settlement sweep | `finance/lending-night.ts:132` | source-verified |
| `fsaPaymentReadout` | Yes - `get_fsa_payment`, `get_programs` | `registry/finance.ts:1740-1743`; `registry/observe.ts:1328` | source-verified |
| `fsaEligibility` | Yes - `apply_grant` handler and `fsaEligibilityForState` | `registry/programs.ts:1240-1251`; `programs.ts:1041-1058` | source-verified |
| `fsaEligibilityForState` | Yes - Night, readout | `programs.ts:1530`; `fsa.ts:95` | source-verified |
| `crpEnrollmentEffects` | Yes - `enroll_crp` response data (advisory output, no mutation) | `src/farmbench/tools/registry/leases.ts:2267` | source-verified |
| `allocateExtendedPrograms` | No production caller - public re-exports only | `src/farmbench/public/engine.ts:278`; `src/farmbench/public/engine-finance.ts:196` | source-verified |
| `arcPaymentCents` / `plcPaymentCents` | Yes - Night and readout | `programs.ts:1612-1664`; `fsa.ts:164-179` | source-verified |
| `fsaReceivableValuation` | Advisory only - readout and payment-notice text, plus public re-exports; no NAV/scoring caller | `registry/finance.ts:1723-1732`; `programs.ts:1670-1675`; `public/engine.ts:527` | source-verified |
| `FSA_AUTHORITATIVE_DEADLINE_DAY` | No caller - exported constant only | `programs.ts:122` | source-verified |
| `arcHistoryYearsFundKey` | Written but never read | `programs.ts:1183-1188`, written `:1461` | source-verified |

## Trace

The prompt's premise that `crpEnrollmentEffects` has no production caller is
**not confirmed by current source**: `enroll_crp` calls it to report
`plantableAcres`, `cropInsuranceAcres`, `rentObligationAcres`,
`landlordStandingDelta` and `gateCode` in its result
(`registry/leases.ts:2267-2272`). It remains advisory in the sense that the
returned numbers are reported, not used to mutate land or lease state, and the
enrolment itself is gated separately by the timely-acreage and stacking checks.
So `lat.md/information-programs.md:35`'s "published advisory helpers" label is
accurate for `allocateExtendedPrograms` but only half-accurate for
`crpEnrollmentEffects`, which is invoked by a live tool (FA-12).

`allocateExtendedPrograms` has no production caller: it is only re-exported
through the public API barrels. Any doc that claims it routes live program
allocation is stale.

`postFsaArcPlc` is live and is the only ARC/PLC settlement path. The read-side
`fsaPaymentReadout` is also live through two tools and shares the settlement
helpers, which is why it cannot invent eligibility that settlement would
reject.

`fsaReceivableValuation` never enters NAV: `computeNav` counts the ledger
`receivables` account at par (`scoring.ts:845`, `:933`, `:992`), and
`postFsaArcPlc` books cash directly on day 215 instead of a receivable at
earning time. A pending FSA payment is therefore invisible to the balance sheet
until it settles.

## Gate classification

- **Live path: pass** - settlement and readout are both wired.
- **Advisory boundary: partial** - `allocateExtendedPrograms` is genuinely
  dead in production, `crpEnrollmentEffects` is not.
- **Settlement/NAV: pass with note** - no receivable, so no pre-payment NAV.
