# Findings and fixes — storm outage automation

Verdict **READY-WITH-GAPS**: the outage → fuel → skip → restore loop is live and ledger-backed;
the remaining gaps are caller-controlled extension and missing paired evidence.

## F1 [High] Outage extension is caller-controlled and uncapped across the year

- **Where:** `src/farmbench/engine/power-system.ts#reportGridOutage` (`extend` branch,
  `outageDaysRemaining = min(MAX_OUTAGE_DAYS, max(priorRemaining, days))`) exposed by
  `src/farmbench/tools/registry/operations.ts#report_grid_outage`.
- **Why:** repeated `extend` calls can keep the grid down indefinitely, across the year
  boundary; no storm or incident id is required. This matches the prompt's stated caveat.
- **Fix:** cap cumulative outage days per crop year, require a live storm/incident id for
  `extend`, and record `outageDaysReportedThisYear` on the power seam.
- **Evidence:** source-verified.

## F2 [High] No storm-continuity profit counterfactual

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** whether backup power pays is not shown by committed evidence; the prompt notes a
  1-day power proxy.
- **Fix:** add a multi-night `storm_backup`/`storm_no_backup` pair with the NAV metric and
  regenerate the reference artifact through the sanctioned script.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Medium] Generator burn ignores actual load

- **Where:** `src/farmbench/engine/power-system.ts#generatorBurnForNight`.
- **Why:** a 20 kW generator burns its rated litres even carrying 1 kW, so fuel cost is
  disconnected from the work done and from `installedAutomationLoadKw`.
- **Fix:** burn on `min(generatorKw, installed load)` with a one-litre floor.
- **Evidence:** source-verified.

## F4 [Low] No outage-end notice or per-outage cost attribution

- **Where:** `src/farmbench/engine/power-system.ts#advancePowerNight`.
- **Why:** the agent cannot reconcile how much a storm cost in fuel or know the grid came
  back except by absence of skips.
- **Fix:** emit one `GRID_RESTORED` notice with litres and cents for the ended outage.
- **Evidence:** source-verified.

## F5 [Low] Repetitive skip notices during a long outage

- **Where:** `src/farmbench/engine/scheduler/index.ts` notice fan-out from automation
  executions.
- **Fix:** key the outage-skip notice on `(ruleId, year, cause)` and update it in place.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `powerAvailable` gates automation on real generator capacity/condition.
- **source-verified** `advancePowerNight` posts a balanced fuel debit and restores the grid.
- **source-verified** compound campaign outage steps cut the grid and open an incident.
- **source-verified** `INCIDENT_PLAYBOOKS` includes a `power_outage` playbook.
