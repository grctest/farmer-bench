# Stage 7 - Service quality and gates

**Contract:** all seven covenants are evaluated by `covenantResults`/`checkLenderCovenants` at the day-306 check; each of the six package documents is required by `lenderPackageStatus`; a missing document or a covenant miss changes terms rather than only a status label; the five key thresholds are computed from state.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Seven covenants evaluated | `LENDER_COVENANTS` has exactly seven entries and `covenantResults` returns one result per entry, unconditionally | source-verified |
| Thresholds | `COVENANT_THRESHOLDS`: working capital 500,000, debt/NAV 0.6, current ratio 1.2, capex 200,000. There are four numeric thresholds in the exported object; the remaining covenants are marker/flag-driven (new debt, insurance, collateral sale) | source-verified |
| Thresholds computed from state | `covenantInputsFromState`: current assets and liabilities from the ledger, debt from `finance.debtCents` + term loans + accrued interest, NAV from `computeNav`, capex from `funds.capex_cents`, markers from `applications`, insurance from `cropPolicyActiveFor` | source-verified |
| Capex is complete | `withCovenantCapex` has exactly one caller: `src/farmbench/tools/registry/machinery.ts` on equipment purchase (line 1274). Structures, land, improvements and other capital purchases do not accumulate | source-verified |
| Six documents required | `LENDER_PACKAGE_DOCUMENTS` has exactly six; `lenderPackageStatus` marks each missing one | source-verified |
| Documents have evidence | only `cash_flow_projection` is verified (`resolveProjectionArtifact`: accountant consult, finance topic, deliverable kind, matching documentKey, quality >= 0.5). The other five are caller-supplied names stamped into `applications` | source-verified |
| Missing document changes terms | `operatingLineLimit` applies 0.8 / +1 pt; rollover refuses `PACKAGE_INCOMPLETE` | source-verified |
| Covenant miss changes terms | waiver fee, `lender_spread_step_up_pts`, RESTRICTED band, rating/reputation default | source-verified |
| Day-306 check is the gate | `checkLenderCovenants` runs at day 275 (mark only) and every Night from 306 | source-verified |
| Insurance covenant is satisfiable | `cropPolicyActiveFor(state)` is true if any active crop policy exists; new insurance is refused after sales-closing day 74 (`src/farmbench/tools/registry/insurance.ts:329`) | source-verified |
| Collateral-sale covenant input can be produced | no writer of `COVENANT_COLLATERAL_SALE_MARKER` exists in `src/` | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_lender_status` (covenant rows, inputs and package), `file_lender_package` (documents), `enroll_insurance` (insurance input), `buy_machine` (capex input).
- **Registration and availability predicate:** unconditional; `get_lender_status` phase `*`.
- **Handler:** `finance.ts#get_lender_status`, `finance-credit.ts#file_lender_package`.
- **Engine mutation:** `covenantInputsFromState`, `covenantResults`, `lenderPackageStatus`, `checkLenderCovenants`.
- **Scheduler/Night caller:** `lending-night.ts#covenantsNight`.
- **Persisted state and invariants:** `programsState.applications`/`funds`; `assertProgramsState` validates covenant marker format and cure-day bounds.
- **Observation/alert:** `get_lender_status.covenants`, `covenantInputs`, `package`; `lenderObservation`; covenant deadlines.
- **Ledger/NAV settlement:** waiver fee posting; debt/term loans in NAV; pledged assets not re-marked.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#covenantResults`, `#checkLenderCovenants`, `#lenderPackageStatus`.
- **Evidence class:** source-verified.

## Assessment

The seven-by-six shape is exactly as documented, and a miss is consequential. What is weaker:

- **Document evidence.** Five of six documents are labels. An agent can file `balance_sheet`, `prior_year_tax_return`, `insurance_proof`, `lease_copies` and `crop_plan` without producing any artifact; only the projection is checked against a paid specialist reply.
- **Capex.** The 200,000-cent cap is computed from state but only one kind of capital spending feeds it, so a farm can exceed the real cap through structures or land and never breach.
- **Insurance.** The covenant is evaluated with no crop id, so any active crop policy satisfies it, and it is unsatisfiable after day 74 for a farm that did not enroll.
- **Collateral-sale covenant.** Its input marker has no production writer, so that covenant can never breach from an actual event.

The "five thresholds" phrase has no single source match: `COVENANT_THRESHOLDS` publishes four numbers. I record that as a contract ambiguity rather than inventing a fifth threshold.

## Findings

- LEND-15 (self-attested documents), LEND-16 (capex undercount), LEND-19 (projection name rejected), LEND-20 (unconditional check), LEND-03 (no collateral-sale writer).
