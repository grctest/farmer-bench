# 4. Best and worst use

## Scope

Verify good and bad use produce different outcomes: correct rate/timing/window
improves the intended variable, while over-application, stale or out-of-window
use produces the documented penalty and is observable.

## Reality

- **Good use.** Applying `mycorrhizal_inoculant` (or `seed_treatment`) to an
  in-window field (stage `planted` → `vegetative`, or no stand) stores an active
  record that raises the physical-quality channel by 1.12 / 1.05 for 120 / 60
  days. The effect is read per tick by `amendmentUptakeFactor`
  (`soil-amendments.ts:479`) and applied to `physicalQualityRaw` in
  `createAgronomySystem` (`agronomy.ts:1879`) before the `[0,1]` clamp.
- **Stacking.** Two simultaneous records of the same id multiply to 1.12² =
  1.2544 and are clamped to `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`. A third
  simultaneously active record of the same id charges
  `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900` per acre
  (`activeSameId >= MAX_ACTIVE_AMENDMENTS_PER_ID = 2`) and stamps
  `overApplicationPenaltyCents` on the record. This is the documented waste
  penalty and is disclosed in the observation alert
  (`amendment:over_applied`).
- **Stale use.** An expired record contributes neutral values (1 / 1 / 0) via
  `isActiveAmendment`. There is no separate "stale waste" penalty for biologicals;
  expiry is surfaced by `amendmentAlerts` within 30 days
  (`AMENDMENT_EXPIRY_ALERT_DAYS`).
- **Out-of-window use.** `amendmentApplicationInWindow` refuses when the stand
  stage is `flowering`, `grain_fill` or `mature`
  (`AMENDMENT_OUT_OF_WINDOW_STAGES`, `soil-amendments.ts:102`). The stage comes
  from `stageForStandGdd` (`src/farmbench/engine/phenology.ts:654`) via
  `advanceCropStandTick`. **The refusal returns `{ok:false, code:'OUT_OF_WINDOW'}`
  and `OUT_OF_WINDOW` is not a registered tool result code** — see BIO-1.
- **Record cap and pruning.** A field holds at most 6 amendment records
  (`MAX_AMENDMENTS_PER_FIELD`), and expired records are never pruned (BIO-3):
  `applySoilAmendment` tests `records.length >= MAX_AMENDMENTS_PER_FIELD`
  without dropping inactive entries, and the invariant
  (`src/farmbench/engine/state/invariants-extra.ts:566`) enforces the raw count.
  After six lifetime applications a field can no longer apply even when every
  record has expired.
- **No burn/leaching/carryover for these two biologicals.** Neither profile
  defines a water-holding uplift or N credit, so the "worst use" outcome is the
  stacking waste penalty, the wasted cost of an application that expires before
  meaningful GDD accrues, and the out-of-window refusal.

## End-to-end trace (stage 4)

| Gate | Evidence |
|---|---|
| Exposed | Single `apply_soil_amendment` entry, window rule in engine constant. |
| Reachable | Window is checked against persisted `field.cropStand.stage`; stage is updated by phenology (`stageForStandGdd`). |
| Executed | Over-application penalty computed inside `applySoilAmendment`; window refusal returned before mutation. |
| Effective | Active-record count controls penalty; uptake clamp caps stacking; expired records drop out of `amendmentUptakeFactor`. |
| Observable | Alerts `amendment:expiring` (≤30 d) and `amendment:over_applied` surfaced in observation; `amendmentProfile` rows show `active`, `remainingDays`, `overApplicationPenaltyCents`. |
| Settled | Penalty included in `costCents` and ledger `fertilizer`/`cash` posting. |
| Repeatable | Same-day duplicate is idempotent; expiry stops contribution on the authored clock. |

## Failure path: out-of-window refusal (BIO-1)

1. Handler calls `applySoilAmendment` → returns `{ok:false, code:'OUT_OF_WINDOW'}`.
2. Dispatcher checks `isKnownToolCode('OUT_OF_WINDOW')`
   (`src/farmbench/runner/dispatcher.ts:1615`) → false.
3. Dispatcher emits `HARNESS_ERROR` and records a harness fault
   (`pushHarnessError`), instead of a clean domain rejection.

This is a real defect: the agent sees a harness fault for an ordinary
out-of-window attempt, and the failure counter path treats it as an error. The
state is still unchanged (non-destructive), and the agent can retry in a valid
window, so recovery is possible, but the code is misleading.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Uptake is clamped at 1.2 | `source-verified` | `soil-amendments.ts#amendmentUptakeFactor`, `#MAX_AMENDMENT_UPTAKE_FACTOR` |
| Third simultaneous same-id record charges 900¢/acre | `source-verified` | `soil-amendments.ts#applySoilAmendment`, `#MAX_ACTIVE_AMENDMENTS_PER_ID` |
| Expired records stop contributing | `source-verified` | `soil-amendments.ts#isActiveAmendment` |
| Out-of-window refused on flowering/grain_fill/mature | `source-verified` | `soil-amendments.ts#amendmentApplicationInWindow`, `#AMENDMENT_OUT_OF_WINDOW_STAGES` |
| Out-of-window refusal becomes `HARNESS_ERROR` | `source-verified` | `dispatcher.ts:1615`, `tool-codes.ts#isKnownToolCode` |
| Expired records are never pruned and consume the 6-slot cap | `source-verified` | `soil-amendments.ts#applySoilAmendment`; `invariants-extra.ts:566` |

## Verdict (stage 4)

**Partially functional** (source-verified). Good vs bad use is differentiated
(penalty, clamp, expiry, window), but the out-of-window rejection is misclassified
(BIO-1) and the record cap never frees expired slots (BIO-3).
