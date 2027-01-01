# 06 · Compliance and acreage

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

`file_acreage_report`, `apply_grant`, `close_program_documents`,
`get_fsa_payment`: verify crop-year/crop/filed-acre keys, deadlines, spot checks
against planted history, stacking, and payment settlement for a lease-only farm.

## Findings summary

- `file_acreage_report` (finance, M/A/E) accepts a leased-only farm (handler
  description says so; no ownership check). It derives
  `eligibleAcres = farmAcreageForAid(state)` and files a keyed
  `acreage_report:<year>:<crop>:<acres>:<filedDay>` plus
  `fsa_acreage_day:<year>:<crop>:<day>` and the compliance marker. Deadline is
  `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137`; late filing returns `DEADLINE_PASSED`.
- `farmAcreageForAid` sums `field.acres + field.pastureAcres` for every field
  (`disaster-aid.ts:158`). A grazing field created by `lease_pasture` sets
  `pastureAcres === acres`, so eligibility double-counts (PTF-07) and allows an
  over-filed report up to the inflated cap.
- `apply_grant` `program_id: 'arc_plc'` records `arc_plc:<ARC|PLC>:<crop>`
  with `fsaElectionDayFor`/`fsaElectionDeadlineFor`; signup window and base-acre
  gates are enforced. `apply_grant` without answers reports the ARC/PLC
  eligibility reasons and spot-check state for `get_fsa_payment`.
- `acreageSpotCheck` compares filed vs planted evidence
  (`fsaPlantedAcresForCrop`: standing crop → field history → base acres).
  `postFsaArcPlc` runs on `FSA_PAYMENT_DAY = 215` (Night sweeps), once per crop
  year, and withholds payment with a specific notice if ineligible/spot-check
  fails. `PAYABLE_SCHEDULED_KINDS` includes crop-share settlements so they also
  reach the wall (F20-01).
- `close_program_documents` resolves the transitive document closure and
  requires a current-year acreage report for `fsa`/`arc_plc` markers.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| File acreage report | `file_acreage_report` (`finance`, M/A/E; `crop`/`cropId`, `filedAcres`/`acres`, optional `year`) | `finance.ts:2020`; no ownership gate | `finance.ts:2022` | validates current-year, `filedAcres <= farmAcreageForAid`; writes key + day marker + compliance marker | None; read by `postFsaArcPlc` at day 215 | `programsState.applications`; `assertProgramsState` | `get_fsa_payment` returns eligibility/spot-check; `get_run_config` not involved | none | `file_acreage_report`, `acreageReportKey` (`programs.ts:963`), `acreageReportDayFor`, `farmAcreageForAid` (`disaster-aid.ts:158`) | source-verified |
| ARC/PLC election | `apply_grant` (`programs`, M/A/E; `program_id:'arc_plc'`, `answers:{election,crop,filedAcres?}`) | `programs.ts:505`; no gate | `programs.ts:525` | validates election/crop/deadline; stores `arc_plc:<E>:<crop>` + `fsa_election_day:<year>:<crop>:<day>`; optional acreage filing | `postFsaArcPlc` at day 215 | `programsState.applications` | `get_fsa_payment` ARC/PLC readout | none | `apply_grant`, `fsaEligibilityForState` (`programs.ts:1051`), `fsaElectionDayFor` (`programs.ts:146`) | source-verified |
| Close program documents | `close_program_documents` (`finance`, M/A/E; `programId` or `requiredDocuments`, `documents`) | `programs.ts:1836`; no gate | `programs.ts:1838` | computes closure status; requires current-year acreage report; writes closure marker | none | `programsState.applications` closure markers | returns `MISSING_DOCUMENT` when incomplete | none | `close_program_documents`, `programDocumentClosureStatus` | source-verified |
| Estimate FSA payment | `get_fsa_payment` (`finance`, `*`; `programId:arc_plc`, `crop`, optional `spotCheck`) | `finance.ts:1914`; no gate | `finance.ts:1918` | read-only `fsaPaymentReadout` | none | reads applications/filed acres/planted evidence | returns `eligible`, reasons, `acreageSpotCheck`, `paymentCents` | receivable valuation | `get_fsa_payment`, `fsaPaymentReadout`, `acreageSpotCheck` (`programs.ts:1748`) | source-verified |
| FSA payment settlement | n/a (Night) | `FSA_PAYMENT_DAY = 215` | n/a | `postFsaArcPlc` checks eligibility + spot check + one per crop-year key | Night sweeps (`settlementSweepsNight`/finance order) | `FSA_PAID_PREFIX` marker; `FSA_PAYMENT` notice | `FSA_ALREADY_PAID`, `ACREAGE_REPORT_LATE`, `FSA_PAYMENT_WITHHELD` notices | receivable → cash by day-215 settlement | `postFsaArcPlc` (`programs.ts:1515`) | source-verified |

## Gates

- **Exposed:** pass — all four tools registered with correct phase and
  provider-visible schema.
- **Reachable:** pass — leased-only fields are accepted; deadlines/signup
  window enforced.
- **Executed:** pass — handlers mutate `programsState.applications`;
  Night settlement runs.
- **Effective:** ⚠️ — spot check is against state-derived planted evidence;
  but `farmAcreageForAid` double-counts `pastureAcres` on grazing fields
  (PTF-07), inflating the filing cap.
- **Observable/recoverable:** pass — reasons and spot-check output returned.
- **Settled/durable:** pass — once-per-crop-year payment key; ledger postings.
- **Repeatable:** pass — next year's key differs by `yearIndex`.

## Status

- Evidence class: `source-verified`.
- Outcome: functional for a cash-rent tenant; grazing-acre cap defect
  (PTF-07); runtime not re-probed.

**Post-remediation (2026-12-31):** `farmAcreageForAid` counts a grazing field once (PTF-07), so the acreage filing cap matches real acreage. See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
