# Equipment operator findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established in this
source-only pass. Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365.

Summary: **Critical 0 · High 0 · Medium 1 · Low 3**.

Enhancement pass (source-first re-verification, no runtime probe): 3 confirmed, 1 corrected,
0 invalidated, 0 new. Counts unchanged.

---

## OPE-01 (Low) `operator` role is paid from the `machinery` band key

- **Evidence class:** source-verified.
- **Exact source:** `ROLE_WAGE_BAND` (`engine/labour-management.ts:139-145`); machinery band
  1800–3200¢/h (`catalog/data/labour/labour.json:4-8`); hire resolves the band via
  `ROLE_WAGE_BAND[role]` (`tools/registry/labor.ts:440-452`).
- **Why it matters:** the role string and the catalog band key disagree; any doc that says
  "operator band" is wrong, and a future band rename could silently fall back to the widest band
  if the mapping were bypassed.
- **Exact fix:** keep `ROLE_WAGE_BAND` as the sole mapping (already true) and document the
  aliasing; optionally add a `machinery`-keyed comment in `labour.json`.
- **Regression scenarios:**
  - *Positive:* hiring an operator with a wage of 2500 succeeds and is paid from `machinery`.
  - *Negative:* a wage of 3500 returns `WAGE_OUT_OF_BAND` for operator.
- **Re-verified (enhancement pass):** `engine/labour-management.ts:139-145`,
  `catalog/data/labour/labour.json:4-8`, `tools/registry/labor.ts:440-452,478-484` -
  source-verified; unchanged.

## OPE-02 (Medium) Daily-cap gate passes trivially when `lastProgressHours` is absent

- **Evidence class:** source-verified.
- **Exact source:** `operatorQualifiedForOperation` calls
  `workerAvailable(worker, order?.lastProgressHours ?? 0)` and
  `workerWithinDailyShiftCap(state, worker, order?.lastProgressHours ?? 0)`
  (`engine/scheduler/index.ts:312-320`).
- **Why it matters:** with no `lastProgressHours` on the order, both the availability and the
  day-cap checks are evaluated with 0 requested hours, so they cannot reject an operator who is
  already near the `shiftHours × 1.5` cap for other reasons. The hour charge is also a flat
  `HOURS_PER_ORDER_PHASE_TICK = 2` per active order per phase (`labor.ts:481`,
  `labor-system.ts:577-581`), not the order's real hours.
- **Exact fix:** require a positive requested/vorder hours value (from the order's acreage or a
  persisted estimate) so the cap check is non-vacuous; charge actual order hours to
  `recordOperatorHoursWorked`.
- **Regression scenarios:**
  - *Positive:* an operator already at 11.5 h on a 12 h cap is refused a new 2 h order.
  - *Negative:* an operator at 1 h is accepted.
- **Re-verified (enhancement pass):** `engine/scheduler/index.ts:312-320`;
  `workerWithinDailyShiftCap` at `engine/labor.ts:509-542`; `HOURS_PER_ORDER_PHASE_TICK` at
  `engine/labor.ts:481` and its charge at `engine/labor-system.ts:577-581` - source-verified;
  unchanged. The prompt's post-remediation note claims OPE-02 resolved via `assign_task` passing a
  real overtime flag; that concerns overtime *pay*, not this binding gate, which still evaluates
  with `lastProgressHours ?? 0`.

## OPE-03 (Low) Cold-start / calibration gates only partially traced

- **Evidence class:** source-verified (declared), partially traced.
- **Exact source:** `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER` (`engine/machinery.ts`);
  pre-bind gates in `engine/scheduler/machine-capability.ts`.
- **Why it matters:** these are advertised operator constraints (cold start delays, overdue
  calibration) that this pass did not fully trace end to end, so their enforcement severity is not
  established here.
- **Exact fix:** n/a (verification gap); add a targeted trace/test of `machine-capability.ts` gates.
- **Regression scenarios:**
  - *Positive:* a cold machine's first job of the day shows extra upset/wear.
  - *Negative:* a warm, calibrated machine has no cold-start penalty.
- **Re-verified (enhancement pass) - corrected:** the cold-start half is a live pre-bind gate:
  `scheduler/machine-capability.ts:266-284` returns `COLD_START_REFUSED` when
  `winterDiesel !== true` and `coldStartFailureRisk(...) > 0`, and overdue service returns
  `DUE_SERVICE` (`:246-256`). Calibration is *not* a pre-bind gate: it appears only as the
  `calibration_check` work-order operation (`scheduler/work-orders.ts:380`) and as alert hints
  such as `SPRAYER_UNCALIBRATED -> calibrate_equipment` (`observe-alerts.ts:3276-3280`). The
  original "partially traced" status is therefore closed: cold start is enforced, calibration is
  advisory. Severity stays Low (an observability/documentation gap, not a broken gate).

## OPE-04 (Low) Stale wage numbers and private Night helpers in citations

- **Evidence class:** source-verified.
- **Exact source:** the prompt states a global "1500–3200¢" validation, but bands are per role
  (`labour.json:4-23`; operator is 1800–3200). `rollInjury` (`labor-system.ts:211-276`),
  `rollWorkerIllness` (`:282-310`) and `runNightDomainPasses` (`:487-525`) are module-private.
- **Why it matters:** stale numbers and private-symbol citations mislead tooling and agents.
- **Exact fix:** cite the per-band values and either export the Night helpers or correct the
  references.
- **Regression scenarios:**
  - *Positive:* a symbol/wage-doc check finds current band values and resolvable symbols.
  - *Negative:* a removed symbol is still reported.
- **Re-verified (enhancement pass):** per-role bands are `catalog/data/labour/labour.json:3-24`
  (field 1500-2600, livestock 1600-2800, logistics 1700-3000, machinery 1800-3200); the Night
  helpers remain unexported with line drift: `rollInjury` `labor-system.ts:212`, `rollWorkerIllness`
  `:283`, `runNightDomainPasses` `:487` - source-verified; unchanged in substance.

---

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| OPE-01 | Low | Confirmed |
| OPE-02 | Medium | Confirmed - prompt's "resolved" note does not cover this gate |
| OPE-03 | Low | Corrected - gap closed: cold start enforced, calibration advisory |
| OPE-04 | Low | Confirmed - minor line drift |

Counts: confirmed 3, corrected 1, invalidated 0, new 0. No runtime probe was authorized; every
disposition is source-verified.
