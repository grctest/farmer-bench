# Stage 5 — Fatigue, PPE, and safety

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **partially functional**. Fatigue accrues and gates availability; PPE stock is
a hard prerequisite for a flower cut and measurably lowers Night injury odds; injuries and
illness remove a hand. The published `safetyHazardRate` has no caller (SL-14), and the
flower-cut hours arithmetic breaks the fatigue loop before it can be exercised (SL-01).

## Evidence matrix

| Element | Symbol / caller | Behaviour | Evidence |
|---|---|---|---|
| Rest tool | `rest_worker` · `labor.ts#laborToolEntries` (47.05, `M/A/E`, `available`: any employed hand) | sets `timeOffDays`; `workerAvailable` returns false while `timeOffDays > 0`; no cash movement | source-verified |
| PPE buy | `buy_ppe` · `src/farmbench/tools/registry/compliance.ts:972` → `labour-compliance.ts#buyPPE` | `PPE_PROFILES` costs; `equipment`/`cash` ledger pair; line merged up to `MAX_PPE_LINES=12`; `INSUFFICIENT_FUNDS` before mutation | source-verified |
| Cut PPE gate | `labour-compliance.ts#flowerCutPPEStocked` (used `labor.ts:288`) | requires `ppeId === 'cut_gloves'` with `usablePPEQuantity ≥ 1`; refusal `PPE_REQUIRED`, `enablingTool: 'buy_ppe'`, no lot minted | source-verified |
| PPE hazard | `#ppeHazardFactor` / `#ppeStatus` | strongest stocked line scaled by `min(1, allocated / employed)` ⇒ `1 − coverage × (1 − best)`; `cut_gloves` 0.6 | source-verified |
| Night injury | `src/farmbench/engine/labor-system.ts:246` (private `rollInjury`) called at `:865` with `heatFactor` from `weatherForStateRead` | `ergonomicInjuryRate` for ≥ 6 h; `safetyIncidentRate(…, ppeFactor)` for ≥ 8 h; certified halves via `applyCertifiedDiscount`; draws on `labor` stream | source-verified |
| Injury availability | `workerAvailable` (labor.ts:518) | `injury === undefined && illness === undefined`; injury sets `daysRemaining` 2 (minor) / 4 (serious) | source-verified |
| Fatigue | `#fatigueGainForHours` (`5 × (hours − 8)`, cap 100), `#NIGHT_FATIGUE_RECOVERY_POINTS` 12 | `updateWorkerDay` per cut, then nightly recovery for every surviving hand | source-verified |
| `evaluateWorkSafety` / `safetyHazardRate` | `safety.ts:72 / 21` | `evaluateWorkSafety` gates certifications for spray/pesticide/transport/equipment (`workforce.ts:318`, `task-assignments.ts:322`, activation); `safetyHazardRate` has **no production caller** — the live path is `safety-system.ts#safetyIncidentRate` | source-verified |
| Inspection | `schedule_safety_inspection` / `complete_safety_inspection` (`labor.ts`, order 49.87) | booked fee; completion id-keyed per crop year; drives the `safety_inspection_done:<year>` marker and deadline alert | source-verified |

## What actually changes during repeat cutting

Source-derived, on the opening 20-acre zone:

- `postFlowerCutLabour` books `hours = 24` and calls `updateWorkerDay` with
  `fatigueGainForHours(24) = 5 × 16 = 80`, so a single cut would lift fatigue from 0 to 80
  (and 90+ is the availability cutoff). With 12-night recovery, a second cut would come after
  one or two nights — **except** the same 24-hour booking is refused by the shift cap first
  (SL-01).
- `flowerCutPPEStocked` gates the cut outright: without cut gloves the cut is refused
  `PPE_REQUIRED` and no lot, counter advance or cash posting happens.
- `ppeHazardFactor` enters `rollInjury`'s `ergonomicInjuryRate` and `safetyIncidentRate`
  indirectly (allocation scaled by headcount). A `cut_gloves` line covering the whole crew gives
  0.6, which measurably reduces the injury rate; one pair for five hands gives
  `1 − 0.2×0.4 = 0.92`.
- Heat (`heatInjuryFactor`, `tMaxC > 32`) multiplies the Night incident rate.
- The `get_worker_exposure` read publishes `heatFactor`, `strainRate`, `ppeFactor` and
  `incidents` so the agent can see exposure before a shift.
- The flower cut does not *settle* any fatigue debit into value or cost itself; `workerSkillFactor`
  (which carries a `fatigueDebit`) is not called for flowers (SL-07).

## Verdict

- Exposed/Reachable/Executed: pass — rest, PPE, inspection and the Night injury roll all run.
- Effective: partial — PPE changes injury odds and is a cut prerequisite; fatigue gates
  availability, but the repeat-cut fatigue loop is masked by SL-01, and fatigue has no
  per-cut quality/cost effect.
- `safetyHazardRate`: published, zero-caller (SL-14, Low).
- Runtime: **not re-probed**.
