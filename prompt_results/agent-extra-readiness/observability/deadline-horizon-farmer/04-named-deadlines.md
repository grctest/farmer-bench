# 04 — Named deadlines

## Scope

Confirm named contract dates, lease notices and RMA cutoffs use a much longer
(~60-day) horizon, and check that the named deadline has an action that can
actually be taken.

## What the docs promise

- `lat.md/tools.md#Observations` — "Deadlines also include state-backed contract,
  insurance, certification, lease and compliance dates on a 60-day horizon".
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — the insurance calendar
  has one authority: `policyDeadlineDay` reads each persisted policy's own
  dates; the RMA table is Jan-based and `rmaDeadlineRunDay` converts it once to
  run days; the RMA cutoff is on the same authority.

## What the code does (source-verified)

- `src/farmbench/engine/observe-alerts.ts#NAMED_DEADLINE_HORIZON_DAYS = 60`
  (line 362); `namedDeadlines` (line 780) pushes named rows with
  `daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day)`.
- `observe-views.ts` (lines 7672–7684) filters `namedDeadlines(...)` with
  `daysUntil <= NAMED_DEADLINE_HORIZON_DAYS`, clamps overdue rows to −7 and sets
  `overdue: true`.
- Named sources include market contract delivery/payment, specialty delivery,
  options/futures expiry, term-loan due, the four generic RMA dates, per-policy
  RMA dates, certification expiry/reinstatement, lease notice/renewal,
  negotiation expiry, herd work, lease rent (from `upcomingObligationItems(60)`),
  non-crop renewal, compliance/labour filings, payroll, safety inspection, power
  outages, estimated tax/annual return, FSA/CRP/ACP, ecosystem end, transitional
  completion, lender review/line/covenant, auction close, and chain windows.
- **Horizon boundary probed:** at day 124 the lease rows are absent; at day 125
  `lease:home_place_40:notice` / `:renewal` appear with `daysUntil: 60`; at day
  130 with 55.
- **RMA Dec 10 bypasses the horizon:** `observe-views.ts` lines 7693–7712 append
  `insurance:rma:dec10_cutoff` unconditionally when the filtered `named` list
  does not contain it. The fallback row has no `severity`.
- **Action coverage gaps:** `insurance:rma:premium_due` (line 923), the
  per-policy `insurance:<id>:premium_due` (line 953) and
  `certification:<id>:expiry` (line 966) are pushed with no `enablingTool`.
  No premium-payment tool exists (`TOOL_REGISTRY` has no name matching
  `/premium/`); premiums are auto-billed by
  `src/farmbench/engine/finance/insurance-night.ts#billInsurancePremiums`
  (line 61).
- **Lease notice state:** `namedDeadlines` pushes `lease:${id}:notice` and
  `lease:${id}:renewal` for every non-terminated lease using the current
  `yearIndex`, ignoring (a) the `lease_notice:<leaseId>:...` application marker
  written by `give_lease_notice` and (b) `noticeYearIndex` / `renewalYearIndex`
  set by `renewLeasesOnNoticeDay` (`lease-engine.ts:1625`).
- **Contract delivery hint:** `contract:delivery:${id}` names `schedule_delivery`
  (`observe-alerts.ts:828–840`) although `schedule_delivery` only books elevator
  receiving capacity (`tools/registry/logistics.ts:1371`); forward-contract
  delivery is automatic at Night through `settleDueForwardContracts`
  (`marketing-contracts.ts:973`, called from `market-system.ts:569`).

## Probe evidence (`--seed 1`)

`probes/probe-04-named-deadlines.seed1.ts` (output
`probe-04-named-deadlines.seed1.out`), clock-injected seed-1 state:

| Day | Lease rows | Insurance rows |
|---|---|---|
| 1 | lease_rent@0 | filing:insurance_sales_closing@14, insurance:rma:sales_closing@14, dec10_cutoff@284 |
| 124 | lease_rent only | — (lease rows absent: >60d) |
| 125 | filing:lease_notice@60, lease:notice@60, lease:renewal@60 | dec10@160 (beyond 60) |
| 130 | filing:lease_notice@55, lease:notice@55, lease:renewal@55 | acreage_report@7, premium_due@38 (**no tool**), dec10@155 |
| 190/200 | lease notice/renewal overdue (−5/−7) | — |

`probes/probe-05-deadline-slice.seed1.ts` confirms at day 130 (pre-enrollment):
18 deadlines, with `insurance:rma:premium_due` the only row with no `enablingTool`;
every present enabling tool resolves in the registry.
`probes/probe-06-action.seed1.ts` confirms `TOOL_REGISTRY` contains zero
premium-named tools and that after `enroll_insurance` the new policy rows also
carry no `enablingTool` (4 rows without a tool).

## Verdict

**Partial pass.** The 60-day horizon is live for named dates, including the
lease notice (appears exactly 60 days before its action deadline) and the RMA
dates. Defects:

- Named deadlines exist that the agent cannot act on (`insurance:rma:premium_due`
  and per-policy premium due; `certification:*:expiry` has no tool named). **F2**
- Generic RMA rows are unconditional (show with no policy) and never clear after
  enrollment; per-policy rows lose enabling tools. **F3**
- The Dec 10 cutoff bypasses the 60-day filter (284 days out at day 1) and has
  no severity. **F4**
- Lease notice/renewal rows ignore the notice marker and term year and become
  permanently overdue after day 185. **F1**
- `contract:delivery` names a capacity-booking tool rather than the actual
  automatic delivery mechanism. **F7**

