# Debt-spiral / bankruptcy farmer — analysis

**Analysis-only audit.** No source, rules, golden files, fixtures, or `lat.md/` files were modified. No proposed fix was implemented. Nothing was committed. All fixes below are prose only.

## Scope

Reproduce the insolvency lens of `testing_prompts/03-debt-spiral-bankruptcy-farmer.md`: over-leverage, pledge collateral, miss payroll/term payments, let overdrafts persist, take repeated emergency micro-credit, attempt sale of pledged assets, ignore tax/lease obligations, and drive to terminal bankruptcy. Expected denials and a terminal failure are successful test outcomes. Seven failure stages from prompt §3 are assessed: credit gates, covenants, distress, payables, night settlement, terminal path, recovery.

Out of scope (per prompt §5): the farmer's home life and post-death succession. No scoring rule or gate threshold was changed or proposed to be changed to make the run survive.

## Seed, method, grounding

- **Seed:** `1`, provider-free throughout. **No live model provider was invoked.**
- **Docs read in full:** all 56 non-test `lat.md/*.md` files (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus the root `README.md`. Focus: `finance`, `finance-night`, `information-programs`, `enterprise-economics`, `scoring`, `tool-catalog`, plus `simulation`, `tools`, `runner-internals`, `error-model`, `state-model`, `invariants`, `agent-readiness`.
- **Cross-relevance:** `agent-readiness-v2/README.md` and the `land-expansion-leasing-farmer`, `risk-first-insurance-farmer`, `adaptive-strategy-switching-farmer`, `perennial-orchard-vineyard-farmer`, `pure-tenant-farmer` scenario folders; `agent-readiness/findings-and-fixes.md`; `agent-readiness/implementation-status.md`. Relevant v2 IDs: LE-01/03/04/05/06/12, RF-12, S6 (lien bypass).
- **Reality check:** every source symbol in prompt §4 was opened and traced to a current `src/<path>:<line>` (see per-stage docs). Several v2 statements are stale because the tree is being edited concurrently; findings below are from the code as actually traced, not from those older claims.
- **Runtime evidence:** provider-free probes written under `/tmp/opencode/debt-spiral-bankruptcy-farmer/` and run with `bun` (v1.4.4, `/workspace/.tools/bun`). Both engine-level probes and real `createRun({seed:'1'}) → createSession → invokeTool → end_phase/end_day` dispatcher probes were captured. Probe commands are listed at the end.

### Transient conditions (disclosed)

While editing was in progress concurrently, two transient errors appeared and were retried until resolved: (1) a duplicate `const housing` in `src/farmbench/tools/livestock/registry-livestock-sales.ts:718/739`, which blocked all dispatcher imports; (2) `ReferenceError: seededRun is not defined` in `src/farmbench/runner/dispatcher.ts:314`. Neither was edited by this audit. After the concurrent edit resolved, all dispatcher probes completed. All numbers below are real captures; nothing is fabricated.

### Runtime evidence actually captured (seed 1)

| Probe | Result |
|---|---|
| Dispatcher `request_credit {equipment_term, 900,000,000, rating:'A'}` | `OK`, 1050 bps, scheduled disbursement; **no cap, no binding denial screen** |
| Dispatcher `request_credit {government_direct}` (no recorded denial) | `CREDIT_DENIED` / `COMMERCIAL_DENIAL_REQUIRED` |
| Dispatcher `request_credit {government_direct, 900M}` after `record_credit_denial` | `OK`, capped to **40,000,000c** (`cappedFromCents: 900000000`) |
| Dispatcher `request_emergency_micro {2,000,000}` | `OK`, `drawnCents: 500000`, `cappedCents: 1500000`, 8%/10d |
| Repeated `request_emergency_micro {500000}` | both `OK` — **no cumulative cap** |
| Dispatcher `borrow_operating_line 5,000,000` then `+1` | `OK` at the line; `INVALID_AMOUNT` "exceeds the operating line" beyond it |
| Dispatcher `pledge_collateral {utility_tractor_75, 1,000,000}` → `sell_machine` | pledge `OK`, `borrowingHeadroomCents: 600000`; pledged machine sale **`OK`** (proceeds 538,264c) |
| Dispatcher `sell_spot` with pledged lot, then after `release_lien` | `SALE_REQUIRES_LIEN_RELEASE` → after release `INVALID_SALE` (no lot) |
| Dispatcher `file_lender_package` with all six required doc ids | only 4 accepted; `get_lender_status` still reports 5 missing, `rollover: PACKAGE_INCOMPLETE` |
| Engine `checkLenderCovenants` breach at day 310 / 311 | waiver fee posted once; day 311 sets `defaultedLoanId:'COVENANT'`; `assertStateInvariants` **THREW** `defaulted loan must remain in finance state` |
| Engine `applyOverdraftDistress` (cash<0, debt≥line, 3 neg days) | 10,000c fee posted once, rating B→C, `OVERDRAFT_DISTRESS` notice |
| Engine micro interest at day 5 / day 10 | 500,000c unchanged at day 5; **540,000c** at day 10 (8% once per 10 days) |
| Engine `bankruptcyReason` thresholds | `loan_default`, `payment_failure_cascade`, `insolvent` (3 days), `persistent_negative_cash` (cash<−200,000, debt≥line, 5 days) all fire; 4 days → `null` |
| Dispatcher terminal probe: borrow to line, drain to −500,000c, advance one Night | `end_phase` → **`BANKRUPT` / `payment_failure_cascade`**, `mandatoryPaymentFailure.kind='lease_rent'`, `navBasis:'forced'` |
| Terminal gate probe | mutations (`borrow_operating_line`, `request_emergency_micro`, `sell_spot`) → `BANKRUPT`; `get_upcoming_obligations`/`get_observation` → `OK`; clock frozen (ticks 4→4) |
| `scoreFarmRun` on terminal state | `outcome:'bankrupt'`, `profitCents:−21,474,669`, bases holding 11,072,173c / forced 5,111,331c |
| `terminalSettlementPayout` (engine) | `insolvency` populated (`liquidationOrder: [cash, equipment, land, livestock, inventory]`, 900,000c recovered/discharged) — but **no production caller** |
| Engine recovery `repayOperatingLine` to zero | `debt:0`, `bankruptcyReason:null` (recovery works *before* the terminal gate) |

## Verdict table per failure stage

| Stage (prompt §3) | Verdict | One-line evidence |
|---|---|---|
| 1. Credit gates | **Partial** | Micro cap, D-rating and government-denial gates fire; commercial `equipment_term` is uncapped (900M approved) and the calibrated denial screen is computed but non-binding; `get_credit_status`/`get_lender_status` are argument calculators. |
| 2. Covenants | **Unguarded** | `file_lender_package` activates checks, but its document vocabulary cannot satisfy `LENDER_PACKAGE_DOCUMENTS`; the uncured-breach path writes an invalid `'COVENANT'` sentinel that fails invariants. |
| 3. Distress | **Partial** | Overdraft fee and rating event fire exactly once at the 3-day gate; the rating downgrade is bypassable because `request_credit` prefers a caller-supplied `rating`. |
| 4. Payables | **Guarded** (visibility) / **Partial** (remedies) | `get_upcoming_obligations` and `project_cash_flow` show the payable wall and shortfall before failure; inflows are excluded and no enabling tool is named for the failure. |
| 5. Night settlement | **Guarded** | Fixed subsystem order, single interest/micro postings, `insolventDays` counter, forced NAV basis; `mandatoryPaymentFailure` can fire after one Night with an overdrawn, line-maxed farm. |
| 6. Terminal path | **Guarded** (gate) / **Partial** (insolvency mechanics) | Shared `bankruptcyReason` freezes the run and gates dispatcher calls; liquidation priority/discharge are only reachable through the unwired `terminalSettlementPayout`. |
| 7. Recovery | **Partial** | Pre-terminal repayment clears debt and the gate; post-terminal there is no tool to clear `defaultedLoanId`/`mandatoryPaymentFailure`, and `refinance_loan` refuses defaulted loans. |

## Summary

The terminal bankruptcy machinery itself is the strongest part of this lens: a single shared `bankruptcyReason`, a dispatcher `BANKRUPT` envelope that blocks mutations while preserving `get_*` reads, a forced-liquidation NAV basis, and a frozen clock all behaved as documented in seed-1 probes. The payable wall also gives the agent real advance warning.

The insolvency path is *not* well-guarded on the way in. An agent can borrow an uncapped 900M term loan with a self-attested rating, repeat $5k emergency draws without a cumulative limit, report pledge "headroom" that cannot actually raise the operating line, sell pledged machinery without a lien release, file a lender package that can never be complete, and hit an invariant-invalid `'COVENANT'` default sentinel if it breaches covenants. The documented insolvency priority/discharge helpers compose correctly but are only called by `terminalSettlementPayout`, which has no production caller. Two of these gaps are already recorded by agent-readiness-v2 (LE-03/LE-04/LE-05, RF-12, S6); the document-vocabulary mismatch and the non-binding denial screen are new to this lens.

## Documents

- `01-credit-gates.md`
- `02-covenants.md`
- `03-distress.md`
- `04-payables.md`
- `05-night-settlement.md`
- `06-terminal-path.md`
- `07-recovery.md`
- `findings-and-fixes.md`

## Probe commands

```sh
cd /workspace/farmer-bench
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe0-orientation.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe1-min.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe2-engine.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe3-toolhandlers.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe4-package-lien.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe5-spiral.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe6-dispatcher-spiral.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe7-terminal.ts
/workspace/.tools/bun /tmp/opencode/debt-spiral-bankruptcy-farmer/probe8-lien.ts
```
