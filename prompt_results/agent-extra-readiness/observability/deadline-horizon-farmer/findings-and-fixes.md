# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`.
Evidence classes: `source-verified`, `runtime-probed-seed1`,
`time-injected-seed1-state`, `committed-reference-artifact`. Probe outputs are
under `probes/`.

Severity-ranked findings:

---

## F1 — High — lease notice / renewal deadlines never clear and go permanently overdue

**What is wrong.** `namedDeadlines` pushes `lease:${lease.leaseId}:notice` and
`lease:${lease.leaseId}:renewal` for every non-terminated lease using the
current `yearIndex` and `lease.noticeDay` / `lease.renewalDay` unconditionally.
It ignores:

- the `lease_notice:<leaseId>:...` marker written by `give_lease_notice`
  (`src/farmbench/tools/registry/leases.ts:2296`);
- the `noticeYearIndex` / `renewalYearIndex` stored on the agreement by
  `renewLeasesOnNoticeDay` (`src/farmbench/engine/lease-engine.ts:1625`).

**Live-caller chain.** `get_observation` → `dispatcher.invokeTool` →
`observe.ts#buildObservation` (line 5509) → `observe-views.ts` deadline assembly
(7672) → `observe-alerts.ts#namedDeadlines` (988–1002).

**Observed.** `probes/probe-06-action.seed1.out`: after `give_lease_notice`
returns `OK` and writes `lease_notice:home_place_40:130:0`, the deadline slice
still contains `lease:home_place_40:notice` and `:renewal`. `probes/probe-04-named-deadlines.seed1.out`:
days 190/200 report both rows as `overdue: true` with `daysUntil` clamped to
−5/−7, even though the day-185 renewal has happened.

**Fix.** In `namedDeadlines` (lease block):
- use `daysUntilYearDay(lease.noticeYearIndex ?? yearIndex, lease.noticeDay, yearIndex, day)`
  and the same for `renewalYearIndex`;
- skip the notice row when the term's notice is already recorded (applications
  includes `lease_notice:${lease.leaseId}:` with the matching year index);
- after day 185 suppress the current-term rows (or emit a single completed row)
  so a renewed/terminated lease does not leave a phantom overdue deadline.

---

## F2 — High — named deadlines with no actionable tool

**What is wrong.** These rows are published without `enablingTool`:

- `insurance:rma:premium_due` (`observe-alerts.ts:923`);
- per-policy `insurance:${policy.policyId}:premium_due` (`observe-alerts.ts:953`);
- `certification:${application.id}:expiry` (`observe-alerts.ts:966`).

No premium-payment tool exists in `TOOL_REGISTRY` (probe-06: `premiumTools: []`);
premiums are auto-billed by
`src/farmbench/engine/finance/insurance-night.ts#billInsurancePremiums` (line 61).
Certification tools are `apply_certification`, `log_certification_record`,
`get_certifications`, `reinstate_certification` — none renews an expiring
certification.

**Live-caller chain.** `namedDeadlines` → `observe-views.ts` (7672) →
`observe.ts#buildObservation` → `get_observation`.

**Observed.** `probes/probe-04-named-deadlines.seed1.out` at day 125/130:
`insurance:rma:premium_due` (`daysUntil` 43 / 38) with no `enablingTool` while
the seed-1 farm holds **zero** insurance policies. `probes/probe-06-action.seed1.out`:
`enablingToolCoverage.withoutEnablingTool` is exactly this row, and
`premiumTools` is empty.

**Fix.** Treat these as informational rather than actionable: add an explicit
field (e.g. `advisory: true`) or point `enablingTool` at the read that resolves
them (`get_upcoming_obligations`, `get_certifications`) and update
`noticeEnablingTool`/`validateRegisteredToolReference` accordingly. Gate
`insurance:rma:premium_due` on `state.insurance.policies.length > 0` and on an
unpaid premium for the current year; gate `certification:*:expiry` on a real
renewal path (or add a `renew_certification` tool).

---

## F3 — High — post-enrollment deadline feedback is broken; policy rows lose enabling tools

**What is wrong.** The generic RMA rows (`insurance:rma:sales_closing`,
`:acreage_report`, `:premium_due`, `:dec10_cutoff`) are emitted unconditionally,
and each policy row is emitted without an enabling tool. `enroll_insurance`
writes `filed:insurance_sales_closing:<day>` (the probe response shows
`salesClosingMarker`) but nothing removes the generic row.

**Live-caller chain.** `enroll_insurance` (tools/registry/insurance.ts:217) →
state `insurance.policies` → `namedDeadlines` (observe-alerts.ts:906–959) →
`observe-views.ts` → `get_observation`.

**Observed.** `probes/probe-06-action.seed1.out`: after
`enroll_insurance({crop:'corn', insuredAcres:40})` succeeds (policy `POL-1`),
`genericSalesClosingCleared: false`; the new `insurance:POL-1:*` rows are present
with no `enablingTool`.

**Fix.** Gate the generic RMA rows on "no active/current-year policy" (using the
enrollment `filed:` markers or `state.insurance.policies`), and pass the same
enabling tools to the policy rows (`sales_closing` → `enroll_insurance`, etc.).

---

## F4 — Medium — RMA Dec 10 cutoff bypasses the 60-day horizon and lacks severity

**What is wrong.** `observe-views.ts` lines 7693–7712 re-add
`insurance:rma:dec10_cutoff` after the `named` list was already filtered to 60
days, and the fallback row omits `severity`.

**Live-caller chain.** `namedDeadlines` → `observe-views.ts` (7672–7712) →
`observe.ts#buildObservation`.

**Observed.** `probes/probe-04-named-deadlines.seed1.out`: day 1
`insurance:rma:dec10_cutoff` with `daysUntil: 284`. `probes/probe-05-deadline-slice.seed1.out`:
`beyond60Rows: ["insurance:rma:dec10_cutoff"]`, and that row has `severity: null`
while all other rows have a severity.

**Note.** `tests/unit/tools/leakage.test.ts:159` pins the Dec 10 row in the
day-2 observation, so this is an intentional (or at least test-pinned) exception
that contradicts the `lat.md/tools.md#Observations` 60-day wording.

**Fix.** Either apply the same 60-day filter to the fallback and update the test,
or document the Dec 10 cutoff as a deliberate whole-season always-on row and give
it a severity (`low`). Prefer removing the fallback entirely: `namedDeadlines`
already emits the id whenever it is inside the horizon.

---

## F5 — Medium — `get_upcoming_obligations.deadlines` is a narrower, divergent duplicate authority

**What is wrong.** `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines`
(line 257) is a separate implementation from
`src/farmbench/engine/observe-alerts.ts#namedDeadlines` (780). It covers only
FSA, lender, loans, options, futures, market contracts, contract defaults and
certifications — not insurance, lease, compliance, labour, tax or payroll — and
its `add()` requires `dueDay >= day` (no year rollover).

**Live-caller chain.** `get_upcoming_obligations` (finance.ts:1192) →
`upcomingNamedDeadlines(state, requested)`.

**Observed.** `probes/probe-03-payable-window.seed1.out` day 130:
`get_upcoming_obligations(60).deadlines` returned only `fsa_acreage_report`,
while the same day's `observation.deadlines` had 18 rows (lease notice, insurance
acreage/premium, tax, lender, etc.).

**Fix.** Replace the `upcomingNamedDeadlines` body with
`namedDeadlines(state, state.clock.yearIndex, state.clock.day)` filtered by the
requested horizon and validated through `validateRegisteredToolReference`; keep
one authority.

---

## F6 — Medium — duplicate lease-notice deadlines name different actions; `file_report` does not give notice

**What is wrong.** `COMPLIANCE_FILING_REQUIREMENTS` includes `lease_notice`
(`compliance-system.ts:122`, due day 185), so `namedDeadlines` publishes
`filing:lease_notice` with `file_report`. `file_report` writes
`filed:lease_notice:<day>`, which is not the `lease_notice:<leaseId>:...` marker
`renewLeasesOnNoticeDay` reads. Meanwhile `give_lease_notice` does not write the
compliance `filed:` marker. An agent can therefore "file" the compliance row and
believe notice was given while the lease still auto-renews.

**Live-caller chain.** `file_report` (tools/registry/compliance.ts ~540) →
`programsState.applications`; `renewLeasesOnNoticeDay`
(`lease-engine.ts:1625`) reads only `lease_notice:<leaseId>:...`.

**Observed.** `probes/probe-09-named-deadline-coherence.seed1.out`:
`file_report({report_type:'lease_notice'})` returns `on_time` and clears
`filing:lease_notice`, but `lease:home_place_40:notice` remains; probe-06 shows
`give_lease_notice` leaves `filing:lease_notice` on the wall.

**Fix.** Make the two paths one action: have `give_lease_notice` also record
`filed:lease_notice:<day>` (clearing the compliance row), and have the
compliance-path `lease_notice` call the same lease-notice state mutation; then
drop one of the duplicate deadline rows.

---

## F7 — Medium — contract delivery deadline names `schedule_delivery`, which only books elevator capacity

**What is wrong.** `namedDeadlines` sets the contract delivery row's
`enablingTool` to `schedule_delivery` (`observe-alerts.ts:828–840`). That tool
books elevator receiving capacity (`logistics.ts:1371`); forward contracts are
settled automatically at Night by `settleDueForwardContracts`
(`marketing-contracts.ts:973` via `market-system.ts:569`) from stored inventory.

**Live-caller chain.** `namedDeadlines` → `observe-views.ts` →
`buildObservation`; settlement in `market-system.ts:569`.

**Observed.** Source-verified; no probe can exercise a contract without a
planted-season inventory, but the tool description and the settlement code
contradict the hint.

**Fix.** Point the row at the actual prerequisite action (e.g. `get_contract_terms`
or the storage/sell path that builds inventory) rather than a capacity booking;
or drop the enabling tool when delivery is automatic.

---

## F8 — Low — scheduled payables are invisible on the deadline wall until 3 days out

**What is wrong.** `state.scheduled` items (`contractor_booking`,
`lease_payment`, `coop_capital_call`, `crop_share_settlement`) are only rendered
by `scheduledDeadline` inside the 3-day short filter; `namedDeadlines` only
promotes `lease_rent` from `upcomingObligationItems`. This matches the docs
("obligations and scheduled items stay within three days") but means a scheduled
payable 20 days out is absent from the observation deadline slice.

**Observed.** `probes/probe-08-evidence-and-settlement.seed1.out` (clock-injected
day 100, injected `contractor_booking` and `lease_payment` due day 120):
`observationDeadlineIdsContainingProbe: []` while
`upcomingObligationItems` (30-day) returned both.

**Fix (optional).** If the intent is foresight, promote scheduled payable kinds
into the 60-day named wall (or widen `NEAR_TERM_DEADLINE_DAYS` for scheduled
items); otherwise document that the agent must call `get_upcoming_obligations`.

---

## F9 — Low — `obligationDeadline` does not use year-aware `daysUntil`

**What is wrong.** `observe-alerts.ts#obligationDeadline` (line 413) computes
`daysUntil: obligation.dueDay - day` and `dueYearIndex: yearIndex`; the sibling
`scheduledDeadline` uses `(dueYearIndex - yearIndex) * 365 + dueDay - day`.
`ObligationState` (`finance-state.ts:58`) has no year field, so a cross-year
obligation would be mis-dated.

**Fix.** Route through `daysUntilYearDay(yearIndex, obligation.dueDay, yearIndex, day)`
(or add a due-year field to `ObligationState` and use it).

---

## F10 — Low — `state.obligations` is an unwritten seam

**What is wrong.** No engine/tool code writes `state.obligations`; the seeded run
has `obligations: 0` (probe-02) and only `scenario.ts` initialises it. The
`obligationDeadline` branch of the 3-day window is therefore empty in the shipped
season, and the "recorded obligations" wording in the
`get_upcoming_obligations` description has no producer.

**Fix.** Either remove the seam/description or wire the intended producers that
should record obligations (if any).

---

## F11 — Low — prompt truncation floor keeps only the 8 nearest deadlines

**What is wrong.** `src/farmbench/providers/prompt.ts#truncatePromptToFloor`
(line 478) keeps `observation.deadlines.slice(0, 8)` (sorted nearest first) in
the truncation payload. A 60-day named deadline (lease notice, RMA) can be
dropped when the context is over budget.

**Fix.** Keep a balanced floor slice (e.g. the nearest N plus the nearest row per
named kind) so long-horizon actionable deadlines survive truncation.

---

## Verified negative (not a finding)

- **Lease-rent deadlines do not persist after payment.** `probe-07-feedback.seed1.out`
  runs day 1 → day 2 through the live dispatcher: `lease_rent` due day 1 is
  present on day 1 morning/afternoon/evening, the Night pass writes
  `settlement:lease-rent:home_place_40:0:1`, and the row is gone on day 2 morning.
- Every helper named by the deadline docs has a live caller (no zero-caller
  symbol): `namedDeadlines` → `observe-views.ts:7672`; `obligationDeadline` →
  `observe-views.ts:7686`; `scheduledDeadline` → `observe-views.ts:7689`;
  `upcomingObligationItems` → `finance.ts:1238/1298`, `observe-views.ts:7848`,
  `observe-alerts.ts:1040`, `farm-plan.ts:187`; `policyDeadlineDay` →
  `tools/registry/insurance.ts:825/904`; `rmaDeadlineRunDay` →
  `insurance-engine.ts:60–63`. No zero-caller helper was found.


---

# Implementation status

Re-verified 2026-12-31 against the current tree by the implementing agent. Every
finding below is closed in code and exercised by a regression test or a re-run
of the original seed-1 probe. The original audit evidence above is unchanged.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lease block), new `#leaseNoticeFiledForTerm` | `tests/unit/engine/deadline-horizon-fixes.test.ts` (lease term cases); `probe-04` re-run: day 125/130 shows both rows, days 190/200 show neither; `probe-06` re-run: `deadlineCleared: true` |
| F2 | High | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`insurance:rma:premium_due`, policy `premium_due`, `certification:*:expiry` now name read tools); `src/farmbench/engine/observe-alerts.ts` | `deadline-horizon-fixes.test.ts` (every deadline names a registered tool; no premium rows once billed); `probe-06` re-run `withoutEnablingTool: []` |
| F3 | High | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (generic RMA rows gated on no current-year policy / no sales-closing filing; policy rows carry `enroll_insurance`/`file_acreage_report`/`get_upcoming_obligations`) | `deadline-horizon-fixes.test.ts` (RMA policy gating); `probe-06` re-run: `genericSalesClosingCleared: true` |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` deadline assembly (unconditional Dec 10 fallback removed; Dec 10 now only arrives through the 60-day `namedDeadlines` filter, with its severity) | `deadline-horizon-fixes.test.ts` (day 1 has no Dec 10 row; day 250 row has `severity` and `daysUntil <= 60`); `probe-04`/`probe-05` re-run: `beyond60: []` |
| F5 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` now delegates to `namedDeadlines` filtered to the requested forward horizon | `deadline-horizon-fixes.test.ts` (agrees with observation wall); `probe-03` re-run day 130: deadlines include lease notice, tax, lender rows |
| F6 | Medium | Implemented and verified | `src/farmbench/tools/registry/leases.ts#give_lease_notice` writes `filed:lease_notice:<day>`; `src/farmbench/tools/registry/compliance.ts#file_report` writes the `lease_notice:<leaseId>:<day>:<yearIndex>` markers for active leases; `observe-alerts.ts#namedDeadlines` drops the duplicate `filing:lease_notice` row | `deadline-horizon-fixes.test.ts` (both directions); `probe-09` re-run: `file_report(lease_notice)` clears the lease notice deadline, `give_lease_notice` clears both rows |
| F7 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` contract delivery row already points at `get_contract_terms` in the current tree (auto-settlement at Night) | Source-verified; `deadline-horizon-fixes.test.ts` asserts every published deadline names a registered tool |
| F8 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` promotes `PAYABLE_SCHEDULED_KINDS` scheduled rows inside the 60-day wall; `src/farmbench/engine/finance/obligations-night.ts` exports `PAYABLE_SCHEDULED_KINDS`; `observe-views.ts` de-duplicates merged rows by id | `deadline-horizon-fixes.test.ts` (a `lease_payment` 20 days out appears on the wall); ad-hoc seed-1 clock-injected probe at day 100 confirmed `scheduled:LEASE-PROBE` in `observation.deadlines` |
| F9 | Low | Implemented and verified | `src/farmbench/engine/state/finance-state.ts#ObligationState` gains optional `dueYearIndex`; `src/farmbench/engine/observe-alerts.ts#obligationDeadline` and `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` honour it via `daysUntilYearDay` | `deadline-horizon-fixes.test.ts` (year-aware `daysUntil`) |
| F10 | Low | Implemented and verified | `src/farmbench/tools/registry/finance.ts` `get_upcoming_obligations` description no longer promises a "recorded obligations" producer that does not exist; the persisted seam stays read-only and is documented here | Source-verified; the description is the only agent-facing claim |
| F11 | Low | Implemented and verified | `src/farmbench/providers/prompt.ts#balancedDeadlineSlice` applied in `truncatePromptToFloor` | `deadline-horizon-fixes.test.ts` (a `lease_notice` deadline survives the nearest-eight slice under alert flood) |

## Intentional behaviour changes

- The RMA Dec 10 cutoff no longer appears on the observation wall outside the
  60-day horizon (it appears from day 225 onward); the pinned list in
  `tests/unit/tools/leakage.test.ts` was updated to the new contract.
- `get_upcoming_obligations.deadlines` now returns the canonical named-deadline
  ids (`lender:covenant:0`, `term_loan:due:<id>`, `option:expiry:<id>`,
  `futures:expiry:<id>`, `lease:<id>:notice`, ...) from the single
  `namedDeadlines` authority; the stale id assertions in
  `tests/unit/final-finance-schema-deadlines.test.ts` were updated.
- Scheduled payable kinds (`contractor_booking`, `lease_payment`,
  `coop_capital_call`, `crop_share_settlement`) now publish on the 60-day
  deadline wall as well as inside the 3-day short window; `lat.md/tools.md`
  was updated to match.
- Generic RMA sales-closing/acreage rows are replaced by per-policy rows once a
  current-year policy exists, so `enroll_insurance` visibly clears its row.

## Golden / reference artifacts

No golden hash or reference artifact was regenerated. The deadline slice is an
observation projection, not part of the run-state hash; the seed-1 reference
year (`docs/reference/scripted-year-baseline.json`) remains comparable.
