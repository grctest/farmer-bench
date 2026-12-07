# Stages 7-8: Observation and alerts, profit/invariants/repeatability

Observation must disclose eligibility, enrolled acres, report/payment deadlines and the next enabling tool; a second season must prove persistence; technical and economic results are reported separately.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Observation tool | `get_programs` (`domain: observe`, `phase: *`) | `src/farmbench/tools/registry/observe.ts:1301-1306` | source-verified |
| FSA entries | only crops that already have an `arc_plc:` election | `src/farmbench/tools/registry/observe.ts:1313-1375` | source-verified |
| Eligibility disclosure | `fsaEligibilityForState` + `fsaPaymentReadout` per elected crop | `src/farmbench/tools/registry/observe.ts:1327-1345` | source-verified |
| Deadlines | election `fsaElectionDeadlineFor`, acreage 137, payment 215 | `src/farmbench/tools/registry/observe.ts:1347-1363` | source-verified |
| Enabling tools | `apply_grant`, `file_acreage_report`, `close_program_documents` | `src/farmbench/tools/registry/observe.ts:1369-1373` | source-verified |
| Alert deadlines | FSA election/acreage/payment day deadlines | `src/farmbench/engine/observe-alerts.ts:883-905` | source-verified |
| Invariants | `assertStateInvariants` has no `programsState`/`baseAcres` assertion | `src/farmbench/engine/state/invariants.ts:117-205` | source-verified |
| Readout tool | `get_fsa_payment` (non-payable estimate) | `src/farmbench/tools/registry/finance.ts:1549-1640` | source-verified |
| Receivable valuation | `fsaReceivableValuation` used only by the readout, not scoring/NAV | `src/farmbench/engine/programs.ts:431-463`; `engine/scoring.ts` (no caller) | source-verified |

## Trace
`get_programs` maps each already-elected crop to an entry with `eligible`, `eligibilityReasons`, `baseAcres`, `filedAcreage`, a `payment` readout, dated `deadlines` with `enablingTool`, signup-window state and `enablingTools`. Before an election exists there is no FSA entry at all: the tool does not disclose base acres, eligibility or deadlines for un-elected crops, although `get_fsa_payment` (ARC/PLC mode) can report them for a named crop. Neither tool publishes the AGI ceiling or payment-limit constants.

The FSA payment alert points at `get_fsa_payment` (`observe-alerts.ts:905`) while `get_programs` points at `close_program_documents` (`observe.ts:1361`); both are plausible but the hint is inconsistent.

## Repeatability and persistence
- Election keys and `fsa_paid:<year>:<crop>` keys persist in `programsState.applications`, and `fsaElectionDayFor` recovers the recorded election day across years (`programs.ts:149-188`), so a second season can re-elect and re-verify.
- `programsState` (applications, base acres, funds) is **not** covered by `assertStateInvariants`, so corrupted or negative base-acre/fund values would not be caught by the invariant pass (Medium/Low).
- A 365-day run: not re-probed. Source shows day 215 settlement inside the horizon and day 345 election deadline inside the horizon.

## Results
- **Technical:** Partially functional - loop is fully wired and mostly state-backed, but the ARC price is caller-controlled, the payment limit is per-crop, and observation has pre-election and enabling-tool gaps.
- **Economic:** Not established. The payment is bounded by `FSA_PAYMENT_LIMIT_CENTS` per crop, yet that bound is reachable with a caller-supplied ARC price and can be collected independently on three crops. No seed-level profitability claim is made.
