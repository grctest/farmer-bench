# Findings and fixes — The flower-cull-compost farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — No flower-cull compost feedstock route (Medium)

**Label: source-verified.** `src/farmbench/engine/manure-storage.ts#buildCompostPile:691-735` accepts only `feedstockKg <= facility.levelKg` of a manure facility and stamps a manure species; no flower-cull lot id is consumed. Finished mass is bounded by `COMPOST_FINISHED_SHARE = 0.55` (`:96,726`).

**Fix:** Add a flower-cull feedstock source that debits a cull inventory lot into a windrow with the same turn/cure/finish bounds and a cull species/profile.

### F-02 — No flower-cull waste duty and an uncalled expiry helper (Medium)

**Label: source-verified + runtime-probed.** `src/farmbench/engine/waste-system.ts:63-89` `WasteDutyKind`/`WASTE_DUTY_KINDS` has no flower-cull kind; `chargeWasteDuty` callers at `src/farmbench/tools/registry/operations.ts:204,355` charge real cash, but only for existing kinds. `expiredProductApplied` (`:268`) has no production caller. `get_waste_status {}` is rejected for a missing collection day.

**Fix:** Extend `WasteDutyKind`/`WASTE_DUTY_KINDS` with a flower-cull duty wired to a nightly charge and a named enabling tool; wire or delete `expiredProductApplied`.

### F-03 — Cull donation rejection is misclassified as HARNESS_ERROR (Medium)

**Label: runtime-probed + source-verified.** Seed-1 cull donation leaves balances unchanged but returns `HARNESS_ERROR: tool donate returned unregistered result code UNSOUND_LOT`. `src/farmbench/engine/food-safety.ts:416` now adds cull to `UNSOUND_LOT_GRADES` and `lotConsumptionBlock` returns `UNSOUND_LOT`; `src/farmbench/tools/tool-codes.ts` does not register that code, so `src/farmbench/runner/dispatcher.ts:1460` reclassifies it.

**Fix:** Register `UNSOUND_LOT` in the tool-code vocabulary (with `enablingTool:"sample_lot"`) so the already-correct safety gate surfaces as a named, non-harness rejection.

### F-04 — Prompt premise of a missing cull grade/outlet is stale (Info)

**Label: runtime-probed + source-verified.** `src/farmbench/engine/grade-discounts.ts:64` defines cull; `src/farmbench/engine/flower-quality.ts:53-65` stamps it; the prior `flower_cull` paid cash outlet was removed in d65e9624e and the live sale path refuses cull with `UNACCEPTED_GRADE`.

**Fix:** Correct the audit prompt; keep F-03 as the real rejection-quality gap.

## NOW-FIXED since the prior sweep

- Prior F-01 "cull bunches are sellable for positive cash" — **resolved**: the `flower_cull` channel was removed and `sell_direct` refuses cull at runtime with cash delta 0.
- Prior F-04 "cull lot can be donated for standing" — **resolved**: `cull` was added to `UNSOUND_LOT_GRADES`; runtime donation leaves standing unchanged. Only the rejection code quality remains (F-03).
- Prior F-06 "no runtime probe" — **resolved**: seed-1 cull sale, donation and waste probes now run.
- Prior F-05 "missing cull grade" — **resolved as stale**: grade table and stamping exist.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
