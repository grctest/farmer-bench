# Stage 7 — Observation and alerts

Verdict: **Fully functional**.

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified.

## What the design says

`lat.md/finance.md`: `get_upcoming_obligations` names loan/covenant deadlines with enabling tools; `lat.md/tools.md#Observations`: bounded, actionable-first notices and a 60-day deadline horizon; `lat.md/tool-catalog.md`: `get_lender_status` publishes state-derived terms.

## Complete trace

- Public tools/actions: `get_lender_status` (`finance.ts:1500`, phase `'*'`), `get_credit_status` (`finance.ts:1262`), `get_upcoming_obligations`, `observe`/`get_observation` with the lender slice.
- Registration/availability: read tools are phase `'*'`, so an agent can ground itself in any window; no financing prerequisite hides them.
- Handler/engine projection:
  - `get_lender_status` publishes `borrowingBaseCents`, `covenantBreached`, `covenants` (all seven results with `observed`/`threshold`), `covenantInputs`, `navCents`, `reviewWindowOpen`, `package`/`filedDocuments`, `lineLimit`, `persistedLineLimitCents`, `persistedSpreadPts`, `standingBand`, `rating`, `primePct`, `rateBps`, `nextDue`, `pledgedCollateral`/`pledgedCollateralIds`/`payoffReadyIds`/`releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay`, `rollover`, `termLoans`, `defaultedLoanId`, `lenderIdentity`, `whatIf`/`basis` (`finance.ts:1657–1770`).
  - `src/farmbench/engine/observe.ts#lenderObservation:3954` publishes `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `pledgedLots` with `valueCents`/`warehouseReceipt`/`payoffReady`/`lienReleased`, `receiptedGrainCents`, `advanceCents`, `enforcementActive`, `nextCovenantCheckDay` and validated `enablingTool: get_lender_status` / `payoffEnablingTool: pay_off_lien` (`3971–3998`). It is neutral (`undefined`) when no pledge, breach or default exists.
  - `observe-alerts.ts:4435` maps `SALE_REQUIRES_LIEN_RELEASE → release_lien`, so a blocked sale notice names the next enabling tool; `noticeEnablingTool`/`resolveEnablingTool` normalize hints (`tools.md#Tool contracts and perception`).
  - `enum lender deadlines` in `finance.ts:274–278` names `get_lender_status` for `line_due` (275) and `covenant_check` (306).
- Scheduler/Night: `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices are emitted at Night (`lender.ts:1201–1211`, `:1239–1249`) and surface in observation/deadline walls.
- Persisted state/invariants: all read fields derive from `programsState.applications`/`funds`, `finance.termLoans`, `ledger` balances and `computeNav` — no caller label.
- Ledger/NAV: read-only; `state` returned unchanged. `basis` labels (`recorded`/`hypothetical`) under `whatIf` keep advisory numbers out of settlement (`lat.md/tools.md`, `observe.ts#ObservationBasis`).
- Recovery disclosure: `INELIGIBLE_COLLATERAL` names `record_warehouse_receipt`; `PAYOFF_REQUIRED` names `pay_off_lien`; `NOT_PLEDGED` names `pledge_collateral`; `SALE_REQUIRES_LIEN_RELEASE` names `pay_off_lien`/`release_lien`. No hidden covenant breach is possible for the six live inputs; the seventh is structurally green (F-01), which is the one misleading disclosure.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| `get_lender_status` discloses position, terms, deadlines, collateral, next tool | `finance.ts:1657–1770` | source-verified | pass |
| Observation lender slice is state-derived and bounded | `observe.ts#lenderObservation:3954–4000` | source-verified | pass |
| Blocked-sale code names the enabling tool | `observe-alerts.ts:4435`; `finance-credit.ts:825,937,925` | source-verified | pass |
| Enabling-tool references validated against registry | `enabling-tool-integrity.ts#validateRegisteredToolReference` via `observe.ts:3971` | source-verified | pass |
| Read tools mutate nothing | `finance.ts:1658`, `observe.ts` pure projection | source-verified | pass |

## Findings in this stage

None (F-01's permanently-green covenant is a gate defect, recorded in stage 5).
