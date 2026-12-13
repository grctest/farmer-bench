# Stage 1 - Identity and terms (`arc_plc`)

Entity identity, election key, and the published eligibility/payment constants.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Program identity | `arc_plc`; election key `arc_plc:<ARC|PLC>:<crop>` | `src/farmbench/engine/programs.ts#normalizeProgramId` (`programs.ts:54-63`), key written at `src/farmbench/tools/registry/programs.ts:1271` | source-verified |
| Election kinds | `ARC` or `PLC`, one active election per crop, replaced on re-election | `registry/programs.ts:1157-1165`, `:1289-1301`; `programs.ts:66-75` (`arcPlcElection`) | source-verified |
| Crop key canonicalisation | wheat alias -> `winter_wheat` | `programs.ts#fsaCropKey` (`programs.ts:130-133`) | source-verified |
| AGI ceiling | `FSA_AGI_CEILING_CENTS = 90_000_000` | `programs.ts:296`; enforced `programs.ts:349-351` | source-verified |
| Payment limit | `FSA_PAYMENT_LIMIT_CENTS = 12_500_000` | `programs.ts:294`; applied inside `plcPaymentCents` (`:373`, `:385`) and `arcPaymentCents` (`:404`, `:416`) | source-verified |
| Base-acre factor | `FSA_BASE_ACRE_FACTOR_PCT = 85` | `programs.ts:302`; applied `:383`, `:414` | source-verified |
| ARC revenue guarantee | `ARC_REVENUE_GUARANTEE_PCT = 86` | `programs.ts:298`; applied `:407` | source-verified |
| ARC max payment | `ARC_MAX_PAYMENT_PCT = 10` | `programs.ts:300`; applied `:411` | source-verified |
| Calibrated duplicate of the same values | `baseAcreFactorPct: 85`, `arcRevenueGuaranteePct: 86`, `arcMaxPaymentPct: 10`, `paymentCapCents: 12_500_000`, `agiLimitCents: 90_000_000` | `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` (`calibrated-finance.ts:289-300`) | source-verified |
| Reference prices | corn 442, soybean 1071, winter wheat 635, oats 240 cents/bu | `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` (`:281-287`), re-exported as `FSA_PLC_REFERENCE_CENTS` (`programs.ts:282-283`) | source-verified |
| Enrolment deadline | `FSA_ENROLMENT_DEADLINE_DAY = 30` (`FSA_DEADLINE_BASIS_DAY`) | `programs.ts:123`, `calibrated-finance.ts:323` | source-verified |
| Acreage deadline | `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` | `programs.ts:125` | source-verified |
| Payment day | `FSA_PAYMENT_DAY = 215` | `programs.ts:127` | source-verified |
| Signup window | day 259-345 (Sep 16-Dec 11) | `calibrated-finance.ts#FSA_CALIBRATED_RULES` (`:290-291`), `fsaSignupOpen` (`:301-311`) | source-verified |
| Dynamic election deadline | 345 inside signup, else 30 | `calibrated-finance.ts#fsaElectionDeadlineFor` (`:326-333`) | source-verified |
| `get_programs` exposure of constants | base acres only for already-elected crops; no AGI ceiling, payment limit or base-acre factor | `src/farmbench/tools/registry/observe.ts#get_programs` (`observe.ts:1326-1370`) | source-verified |
| `get_fsa_payment` exposure of constants | none (readout fields only) | `src/farmbench/tools/registry/finance.ts#get_fsa_payment` (`finance.ts:1733-1788`) | source-verified |
| Timing constants exposure | all three deadlines plus signup window are published | `observe.ts:1342-1363`; `finance.ts#get_upcoming_obligations` (`finance.ts:258-266`, `:1057-1064`) | source-verified |

## Trace

The program exists as a single election marker on the flat application seam,
not as a contract record: `arc_plc:<ARC|PLC>:<crop>` in
`programsState.applications` (`lat.md/information-programs.md:39`). The
canonical crop key is `fsaCropKey`, so a `wheat` election is stored as
`winter_wheat` and every downstream consumer (`postFsaArcPlc`,
`fsaEligibilityForState`, `get_programs`) sees one spelling.

The three headline constants are real engine constants and are enforced:

- AGI ceiling: `fsaEligibility` pushes `AGI_CEILING_EXCEEDED` when
  `adjustedGrossIncomeCents > FSA_AGI_CEILING_CENTS` (`programs.ts:349-351`).
- Payment limit: caps both `plcPaymentCents` and `arcPaymentCents` per call.
- Base-acre factor: multiplies the computed per-acre payment by 0.85.

Two independent copies of the same numbers exist: the literals in
`programs.ts:294-302` and `FSA_CALIBRATED_RULES` in `calibrated-finance.ts`.
They agree today, but `postFsaArcPlc` reads the `programs.ts` literals while
`FSA_DEADLINE_BASIS_DAY`, sequestration and the signup window come from
`calibrated-finance.ts`; a calibration edit to one copy would silently diverge
from settlement (finding FA-11).

Exposure is partial: `get_programs` publishes the dated deadlines
(`observe.ts:1342-1358`), `get_upcoming_obligations` publishes the election,
acreage, payment and basis deadlines plus the signup window
(`finance.ts:258-266`), but no tool publishes the AGI ceiling, the payment
limit, the base-acre factor, or (before an election exists) base acres
(finding FA-03). `get_fsa_payment` reports a per-crop readout but no constants.

The payment limit is **not** an enrolment gate in source: `FsaEligibilityInput`
(`programs.ts:315-321`) has no payment-limit field, and the limit only caps the
payment computed later. The prompt's phrasing that the payment limit "gate[s]
enrolment" does not match the implementation (nor statutory practice, where the
limit caps payments).

## Gate classification

- **Exposed: pass.** One `apply_grant` entry (`registry/programs.ts:503`), domain
  `programs`, action `apply`, phase `M/A/E`, and the closed provider schema
  admits `programId`, `program_id`, `answers`, `Answers`, `filedAcres` and the
  audited extras (`schemaWithExtraArgs`, `registry/programs.ts:509-512`).
- **Reachable: pass.** `availableToolsForState` applies no extra predicate to
  `apply_grant`; the standard opening state seeds base acres and APH
  (`scenario.ts:788-791`).
- **Executed: pass.** The handler mutates `programsState.applications` and the
  dispatcher validates invariants after the call.
- **Effective: partial.** Constants are live at settlement, but the payment
  limit is per crop and the ARC price can be caller-inflated (FA-01, FA-02).
- **Observable: partial.** Deadlines are observable; constants and pre-election
  base acres are not (FA-03).
