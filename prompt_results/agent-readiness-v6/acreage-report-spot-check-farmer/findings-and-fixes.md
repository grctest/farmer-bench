# Findings and fixes — the acreage-report and spot-check farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **None fully resolved.** A-03 is partially mitigated (see still-open note); the prompt note confirms no prior finding is fully removed.

## Still open

### A-01 — High — two FSA deadline authorities still published

**source-verified.** `FSA_ENROLMENT_DEADLINE_DAY = 30` (`engine/programs.ts:120`) and the calibrated `fsaSignupOpen` window (`engine/calibrated-finance.ts:301`) are both published in reads (`engine/fsa.ts`, `engine/observe-alerts.ts`). The live `apply_grant` handler sets `authoritativeDeadlineDay = signupWindowOpen ? FSA_CALIBRATED_RULES.signupEndDay : FSA_ENROLMENT_DEADLINE_DAY` (`tools/registry/programs.ts:683-693`), so a day-30 authority remains in the handler and readout.

**Fix (exact symbol):** single-source the deadline: publish the calibrated window in `src/farmbench/tools/registry/finance.ts#financeToolEntries` and `src/farmbench/engine/observe-alerts.ts`, keep day 30 only as `data.deadlineBasis`, and remove the fallback OR in `src/farmbench/tools/registry/programs.ts#programsToolEntries`.

**Positive regression:** on day 260 both obligation reads and `apply_grant` show the election open; **Negative regression:** on day 100 both reads show it closed and `apply_grant` returns `DEADLINE_PASSED`.

### A-02 — Medium — no program-specific invariant

**source-verified.** `programsState` exists (`engine/state/types.ts`) but a source-wide check finds no `assertProgramsState` symbol; `assertStateInvariants` delegates only to insurance/foundation/livestock/community/waste/manure groups.

**Fix (exact symbol):** add `assertProgramsState` in `src/farmbench/engine/state/invariants.ts` (unique application keys, bounded receivables, filed-acre ranges, one paid marker per crop/year) and call it from `assertStateInvariants`.

**Positive regression:** a duplicate `fsa_arc_plc:corn` application fails at the next tick; **Negative regression:** a well-formed application with one payment marker passes with no new violation.

### A-03 — Medium — no filing-time preview verdict (partially mitigated)

**source-verified.** `file_acreage_report` (`tools/registry/finance.ts`) accepts caller acres and returns `OK` with no `previewVerdict`. State-derived checking still occurs only at payment via `fsaPlantedAcresForCrop`/`acreageSpotCheck` in `postFsaArcPlc` (`engine/programs.ts`). New mitigation (prompt note, verified): `get_fsa_payment` now returns `acreageSpotCheck` from `fsaPaymentReadout` (`engine/fsa.ts`), so a variance preview exists through a read tool, not the filing tool.

**Fix (exact symbol):** return `previewVerdict` from `src/farmbench/tools/registry/finance.ts#file_acreage_report` using the same `fsaPaymentReadout`, with pass/withhold and evidence source.

**Positive regression:** filing 20% above planted returns `WITHHOLD` and still records the value; **Negative regression:** filing within 5% returns `PASS` and payment posts on `FSA_PAYMENT_DAY`.

### A-04 — Low — haircut provenance absent from readout

**source-verified.** `fsaReceivableValuation` (`engine/programs.ts`) is consumed in settlement and `fsaNetPaymentCents` applies sequestration (`engine/calibrated-finance.ts`), both read by `fsaPaymentReadout` (`engine/fsa.ts`), which publishes `signupWindowOpen`/`verification` but no haircut percentage or pending balance; no `receivableHaircutPct` symbol exists.

**Fix (exact symbol):** expose `receivableHaircutPct` and the pending balance in `src/farmbench/engine/fsa.ts#fsaPaymentReadout`.

**Positive regression:** a pending ARC receivable is valued once with the published haircut and rolls into NAV; **Negative regression:** a second settlement on the same crop/year is a no-op payment marker.

## Premise / evidence note

Evidence chain: filing, spot-check, closure, stacking and payment handlers all have live callers; only the four ranked gaps above remain.
