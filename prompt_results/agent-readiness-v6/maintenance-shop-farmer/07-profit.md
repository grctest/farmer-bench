# Stage 7 — Profit reconciliation

Persona question: if the agent runs this shop discipline for 365 days, what costs
and benefits actually land in cash and NAV, and is the strategy economically
viable compared with reactive and no-maintenance controls?

## Post-remediation status (2026-12-31)

**Stage verdict: Source-consistent (runtime probe not executed).** The shop repair
quote now matches the NAV-restoring dealer quote, so the shop is no longer strictly
dominated; parts lead time is respected on repeat orders; and only `realism_v1`
exists (MSH-39). A fixed-seed 365-day dispatcher probe was not run, so full-season
runtime profitability is withheld.

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Not verifiable (runtime), and source-derived economics are
unfavourable to the shop path.** No fixed-seed 365-day probe was authorized. The
source allows a partial reconciliation of every term, and it shows the shop job
path is strictly dominated by `repair_machine`. The routine-service path is
self-consistent (charge ≥ NAV gain) and defensible.

## Cost / benefit terms traced to source

| Term | Source authority | Sign | Evidence |
|---|---|---|---|
| Parts purchase | `engine/shop.ts#orderParts` → `SHOP_PARTS` (800–5,500c/unit) posted `repairs`/`cash` | − cash | source-verified |
| Shop job charge | `openRepairJob` → `repairQuoteCents(fullConditionValueCents, gain)` posted `repairs`/`cash` | − cash (too large) | source-verified |
| Routine service | `schedule_maintenance` / Night `runScheduledMaintenance` → `machineMaintenanceCostCents` | − cash, +NAV equal to cost | source-verified |
| Direct repair | `repair_machine` → `machineRepairQuote` (`dealerRepairQuoteCents` / half + parts for yard) | − cash, +NAV | source-verified |
| Repair NAV gain | `repairValueGainCents` (`realisticResaleValueCents` delta) | +NAV | source-verified |
| Fuel | `machineFuelBurnL` × `deliveredFuelPriceCentsPerL`; `fuelDeliveryCostCents` (15c/L + tier discount) | − cash | source-verified |
| Breakdown cost | `machineRepairQuote` downtime + repair + spill/fire liability (`settleMachineFireLoss`, `settlePivotFireExposure`) | − cash/NAV | source-verified |
| Avoided breakdown | no direct term — only the indirect absence of the breakdown branch in `createMachinerySystem` | avoided | source-verified |
| Labour | yard repair clock charges `REPAIR_YARD_LABOUR_HOURS=4` via `updateWorkerDay`; owner hours tracked in `wellbeing.workedHoursToday` | − cash (wages) | source-verified |
| Downtime | `repairDowntimeDays` + `readyTickAfterDays`; capacity excludes out-of-service machines; order pauses | opportunity cost | source-verified |
| Replacement cover | `quoteRepairReplacementCover` = `8,500c/day × days + 900c/acre`, recorded-only, no inventory mint | − cash if booked | source-verified |
| Resale basis | `machineSaleQuoteCents` / NAV `resaleValueCents` | terminal NAV | source-verified |

## Controls (source-derived, not runtime-measured)

| Control | Expected effect on the same seeded state |
|---|---|
| Preventive | Service at the 100 h/500 km gate: pay `machineMaintenanceCostCents` (= NAV restored), reset both clocks, remove the 0.02 overdue uplift, replace the breakdown branch with a scheduled charge. |
| Reactive | Ignore the due clock; pay the full breakdown repair plus downtime, order pause and any spill/fire liability. Because the breakdown `repairQuote` uses the same `dealerRepairQuoteCents`, the expected saving is downtime + spill/fire + avoided 4-day queue, not the quote itself. |
| No maintenance | Let condition fall toward `GROUNDED_CONDITION=40`; `breakdownHazard` rises linearly with `(100-condition)` and the machine stops binding capacity once grounded. |

A fixed-seed comparison would need the dispatcher; the source only guarantees the
direction (preventive ≤ reactive in cash) and the numbers above.

## Standard vs realism_v1

The prompt asks for the two rulesets separately. **There is no `standard` ruleset in
this tree.** `engine/state/advanced-systems-state.ts#RulesetId` is the single literal
`'realism_v1'`, with the comment "Single realism ruleset selector; no legacy
standard mode remains". `difficulty: 'standard'` is a difficulty tier, not a ruleset.
So the only ruleset-specific notes that can be recorded are:

- `realism_v1`: odometer accumulates every phase via `applyMachineOdometer`
  (ruleset-agnostic by design), winter lay-up runs at Night, cold exposure and
  `machineryNeglectUpliftWithLedger` are live.
- `standard`: **not present**; no separate control can be run. This is a
  documentation/audit-scope mismatch (MSH-39).

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | n/a | |
| Reachable | n/a | |
| Executed | **Partial** | every term has a live caller, but the shop quote is wrong (MSH-16) and the lead time is bypassable (MSH-01). |
| Effective | **Partial** | service is NAV-neutral; shop repair destroys NAV. |
| Observable | **Partial** | cost/NAV previews exist for direct repair and service; the shop `open`/`complete` results hide the quote (MSH-31). |
| Settled | **Pass** | all costs post once through the ledger; NAV reads persisted resale. |
| Repeatable | **Partial** | second cycle re-arms service; repeat parts orders are broken (MSH-01). |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| Every profit term traced to a live source authority | source-verified | pass |
| Shop repair quote == NAV restored | source-verified | **fail (MSH-16)** |
| Lead time influences cash planning | source-verified | **fail after first order (MSH-01)** |
| Preventive service charge ≥ NAV gain (no mint) | source-verified | pass |
| Breakdown/uplift wired | source-verified | pass |
| Both `standard` and `realism_v1` runnable | source-verified | **fail — `standard` does not exist** |
| 365-day fixed-seed profit | runtime-probed | **not re-probed** |
