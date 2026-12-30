# Stage 2 — Covenant tests

**Stage verdict:** Partially functional. The seven covenants, thresholds, day-275 pre-check, day-306 remedy, waiver fee, spread step-up, cure deadline, and default path are implemented and reachable. The Night gate omits term-loan-only borrowers, one covenant-input marker has no writer, and the first check depends on an `hasLenderExposure` predicate that does not represent term-loan exposure.

## Covenant tool/Night matrix

| Element | Source | Registration / caller | Persistence and effect | Evidence |
| --- | --- | --- | --- | --- |
| Read-only preview | `get_lender_status` | `src/farmbench/tools/registry/finance.ts#get_lender_status`; phase `*` | Returns `covenants`, `covenantInputs`, `covenantBreached`, `standingBand`, `enforcementActive`, `nextCovenantCheckDay`; no write | source-verified |
| Covenant definitions | `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `covenantResults` | `src/farmbench/engine/lender.ts#covenantResults`; called by both `get_lender_status` and `checkLenderCovenants` | Seven results: minimum working capital (500,000c), maximum debt/NAV (0.6), minimum current ratio (1.2), capex cap (200,000c), no new debt without consent, insurance maintained, no collateral sale without consent | source-verified |
| State-derived inputs | `covenantInputsFromState` | `src/farmbench/engine/lender.ts#covenantInputsFromState` | Uses cash, ledger receivables/inventory/prepaid/prepaid-taxes, operating and term debt, accrued interest, accounts payable, taxes payable, ledger capex, state fee markers, active crop policy, and year-scoped covenant markers | source-verified |
| Day-275 pre-check | `checkLenderCovenants` | Called from `src/farmbench/engine/finance/lending-night.ts#covenantsNight` at the Night close | At day 275 it records the current-year breach markers without charging; the day-275 rollover reads them | source-verified |
| Day-306 check and remedy | `checkLenderCovenants`, `covenantRemedy` | Called by `covenantsNight` after `interestAccrualNight` and `settlementSweepsNight` | On first breach: posts `WAIVER_REQUEST_FEE_CENTS × breachCount` to `professional_fees`/cash, adds spread step-up (`lender_spread_step_up_pts`), stamps `covenant_waiver|<year>`, `lender_cure_by|<year>:313`, `covenant_breach_open|<year>:<covenant>`, and a notice | source-verified |
| Cure/default | `checkLenderCovenants` | Same Night caller | A later nightly pass with no breaches removes breach markers and the new-debt/collateral markers and clears the spread step-up when it knows the policy state; if breaches persist past the cure day, it records `covenant_default:<year>`, applies loan-default consequences, and emits `COVENANT_DEFAULT` | source-verified |
| Repeated-night behavior | `checkLenderCovenants` | Same Night caller | The annual waiver key prevents repeated waiver fees; breach markers are year-scoped; the default key prevents repeated default consequences. Source inspection shows no per-tick duplicate guard for interest accrual, but the finance composer runs the Night tick once per day and this is not a covenant-specific duplication. | source-verified |

## Defects and gaps

### LCF-02 — Term-loan-only borrowers are skipped by the Night covenant gate

`src/farmbench/engine/finance/lending-night.ts#covenantsNight` computes `hasLenderExposure` as:

- `checked.finance.debtCents > 0`, **or**
- any `lender_doc:` application.

`finance.debtCents` is the operating-line principal plus accrued interest only, enforced by the finance invariants (`src/farmbench/engine/state/invariants.ts`). Term loans live in `finance.termLoans` and are not included in `debtCents`. A farm that has only a `termLoan` (for example an equipment, storage, or government product), pays no operating-line debt, and has no filed package is treated as having no lender exposure. `checkLenderCovenants` is not called, so the day-306 insurance, debt-to-NAV, capex, new-debt, and collateral-sale covenants are silently skipped. This is a **High**, source-verified compliance gap.

### LCF-11 — `no_collateral_sale_without_consent` is inert

`covenantInputsFromState` reads `COVENANT_COLLATERAL_SALE_MARKER`, and `recordLienRelease` clears it. No tool or engine path writes it. In particular, `src/farmbench/tools/registry/structures.ts#sell_structure` refuses a pledged structure with `SALE_REQUIRES_LIEN_RELEASE` without writing a marker, despite the design text stating that the refusal writes the marker. Because the sale is refused before mutation, a caller cannot actually sell pledged collateral and breach the covenant; the published covenant is therefore effectively inert and the implementation does not match its documented enforcement path. **Low**, source-verified.

### LCF-01 interaction

Because the year-zero package is incomplete (see [04-review-windows.md](04-review-windows.md)), the day-275 pre-check records breaches from a package state that cannot be made complete. This does not by itself cause a covenant default, but it makes the rollover decision depend on an unreachable package condition.

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | `get_lender_status` exposes all seven results; covenant helpers are live through the Night caller. |
| Reachable | Pass | No phase or domain gate blocks the check; the state-derived inputs are always available. |
| Executed | Partial | The check runs only when `hasLenderExposure` is true; term-loan-only exposure is skipped. |
| Effective | Partial | Breach markers, fees, spread step-ups, cure deadlines, and defaults mutate state and are read back; one covenant marker has no writer. |
| Observable and recoverable | Pass | `get_lender_status` returns covenant results and notice/alert references resolve to `get_lender_status` or `file_lender_package`. |
| Settled and durable | Pass | Breach/waiver/default state is persisted in year-scoped application markers and fee/spread ledger state; it survives ticks and snapshots. |
| Repeatable and economical | Partial | Repeated waiver fees are guarded; a full-year term-loan-only farm would never observe covenant enforcement. No runtime probe was run. |

## Evidence class

All claims in this file are **source-verified**. The prior note's LEND-01 marker behavior was checked and does not reproduce in current source; this is recorded as a current-status correction, not a historical finding.
