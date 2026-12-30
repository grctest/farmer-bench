# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-only; no fixed-seed 365-day run was
executed).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| fixed-seed 365-day run executed | — | — | **Not run** |
| purchase/lease → options → calibration → maintenance → repairs → lay-up flows exist | see stages 1,4,6,7,8 | source-verified | Pass |
| ledger posting authority | `engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| post-invoke invariants | `state/invariants.ts#assertStateInvariants`; `runner/dispatcher.ts` | source-verified | Pass |
| tick boundary | `engine/tick.ts#runTick` includes `createMachinerySystem` | source-verified | Pass |
| second-year persistence: condition, calibration date, compaction | `MACHINE_*` fields / calibrationDays / `field.compaction` persisted in state | source-verified | Pass (source), unprobed |
| guard paths fail safely | stages 11 gates | source-verified | Pass |
| terminal state without harness faults | — | — | **Not verified** |
| economic viability for a fixed seed | — | — | **Not verified** |

## Complete trace

- **Purchase/lease:** `buy_machine` / `lease_machine` (stage 1). Options charge
  and (buy only) calibrate; cash/lease payments post to the ledger.
- **Calibration:** `calibrate_equipment` 1 h/year (stage 4). Whole-field plant
  reads it; zoned plant does not (F-01).
- **Maintenance/repair:** service due on 100 h / 500 km and breakdowns route to
  `repair_machine`/`schedule_maintenance` (stage 6–7).
- **Lay-up:** `lay_up_machine` 8,500¢/year; cold exposure protected; winter
  cold-start risk (stage 8).
- **Settlement:** one ledger authority; `scoreFarmRun` sums
  `machine.resaleValueCents` into machinery NAV; lease returns remove the asset.
- **Persistence:** `assertStateInvariants` runs on post-invoke state from
  `src/farmbench/runner/dispatcher.ts`; the Night machinery pass reassigns the
  machine/field arrays after each tick; invariants are not only checked at
  effect/tick boundaries.
- **Repeatability:** state fields are pure persisted values; a second year
  reads the stamped `calibrationDays`, `condition`, `engineHours`,
  `compaction`. Repeating the cycle is structurally supported but not proven
  here.

## Required follow-up (not done in this pass)

1. Fixed-seed `realism_v1` 365-day run: record seed, opening scenario, horizon;
   buy (after selling the fleet planter) or lease an 8-row planter, calibrate,
   plant within window, observe stand and compaction, service/repair, lay up,
   sell/auction, and reconcile ending NAV against costs.
2. Re-run the same seed to confirm determinism and `assertStateInvariants` /
   `postLedgerEntry` / `runTick` hold; then drive every guard path in
   stage 11.
3. Report technical support and economic viability separately. No reference
   margin is used as proof of this plant's profitability.

## Findings touching this stage

- F-01 (Critical) materially affects what a 365-day run would show.
- F-02 .. F-10 as listed in [findings-and-fixes.md](findings-and-fixes.md).
