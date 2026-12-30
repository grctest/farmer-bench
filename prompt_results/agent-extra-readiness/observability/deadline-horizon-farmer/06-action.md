# 06 — Action

## Scope

Can the agent take the enabling action before the deadline and settle it in
state?

## What the docs promise

- `lat.md/tools.md#Tool contracts and perception` — `noticeEnablingTool`
  normalises every alert/notice/opportunity hint so a text-only agent never
  follows a phantom tool; `validateRegisteredToolReference` rejects unknown ids.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — obligation settlement
  is idempotent and state-backed; `get_upcoming_obligations` names loan,
  covenant, option, futures and contract deadlines with enabling tools.

## What the code does (source-verified)

- Lease notice: `src/farmbench/tools/registry/leases.ts#give_lease_notice`
  (line 2296) records `lease_notice:<leaseId>:<day>:<yearIndex>` and a legacy key
  in `programsState.applications` and appends a `LEASE_NOTICE_GIVEN` notice. The
  handler returns `{timely: filedDay <= agreement.noticeDay}` and commits.
- Insurance enrollment: `enroll_insurance` (tools/registry/insurance.ts:217)
  creates a policy and writes `filed:insurance_sales_closing:<day>` via
  `salesClosingMarker` (see data in the probe); it does **not** clear
  `insurance:rma:sales_closing` from the deadline wall.
- Compliance lease notice: `file_report(report_type='lease_notice')` (named
  requirement, `compliance.ts` ~540) writes `filed:lease_notice:<day>` to
  `programsState.applications`; that marker is **not** the
  `lease_notice:<leaseId>:...` marker that `renewLeasesOnNoticeDay`
  (`lease-engine.ts:1625`) reads, so it does not terminate the lease.
- Premium billing: `billInsurancePremiums` (`insurance-night.ts:61`) posts the
  farmer-paid premium automatically on `policy.premiumDueDay`; there is no
  premium-payment tool in `TOOL_REGISTRY`.
- There is no `renew_certification` tool; certification tool names are
  `apply_certification`, `log_certification_record`, `get_certifications`,
  `reinstate_certification`.
- Contract delivery: no agent action; `settleDueForwardContracts`
  (`marketing-contracts.ts:973`, from `market-system.ts:569`) consumes inventory
  automatically on the delivery day.

## Probe evidence (`--seed 1`)

`probes/probe-06-action.seed1.ts` (output `probe-06-action.seed1.out`):

- Day 130, `give_lease_notice({leaseId: 'home_place_40'})` → `ok: true`,
  `code: "OK"`, `timely: true`, `noticeDay: 185`; state applications contain
  `["lease_notice:home_place_40:130:0", "lease_notice:home_place_40:130"]`.
  The deadline slice **still** contains `lease:home_place_40:notice` and
  `lease:home_place_40:renewal` (`deadlineCleared: false`).
- Day 10, `enroll_insurance({crop: 'corn', insuredAcres: 40})` → `ok: true`,
  policy `POL-1` created with premium 51,400 c, `salesClosingDay: 15`,
  `acreageReportDay: 137`, `premiumDueDay: 168`, `dec10CutoffDay: 285`, and
  `salesClosingMarker: "filed:insurance_sales_closing:10"`. The observation
  still lists `insurance:rma:sales_closing` (`genericSalesClosingCleared: false`)
  and the new policy rows (`insurance:POL-1:sales_closing`,
  `:acreage_report`, `:premium_due`) appear **without** any `enablingTool`.
- Day 130 (post-enrollment) enabling-tool coverage: 20 deadlines; four rows have
  no `enablingTool` (`insurance:POL-1:sales_closing`, `:acreage_report`,
  `:premium_due`, `insurance:rma:premium_due`); every present enabling tool
  resolves (`unresolvedEnablingTools: []`); `premiumTools: []`.

`probes/probe-09-named-deadline-coherence.seed1.ts` (output
`probe-09-named-deadline-coherence.seed1.out`):

- Day 130, `file_report({report_type: 'lease_notice'})` → `ok: true`,
  `evaluation.state: "on_time"`, applications add `filed:lease_notice:130`; the
  deadline slice loses `filing:lease_notice` but keeps
  `lease:home_place_40:notice` (the real action). `give_lease_notice` after that
  still leaves both domain rows unchanged.

## Verdict

**Partial.** The real action tools (`give_lease_notice`, `enroll_insurance`)
work and settle in state, and every enabling tool that the slice names resolves
in the registry. But two named deadlines have **no action** (premium-due rows,
certification expiry) and one pair of duplicate deadlines actively misleads
(`filing:lease_notice` → `file_report` records a filing without terminating the
lease; `contract:delivery` → `schedule_delivery` books elevator capacity without
delivering a contract).

Findings: **F1**, **F2**, **F3**, **F6**, **F7**.

