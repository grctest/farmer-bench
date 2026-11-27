# Stage 1 — Exposure to injury

**Verdict: PARTIAL — the roll and publication are guarded; exposure recording is unguarded.**

## Intent

`lat.md/community-welfare.md#Owner work capacity` says tools append bounded daily exposure events, `ownerExposureHazard` turns guarded/unguarded work into a capped hazard multiplier and an injury cause, and the Night labour pass applies that multiplier to `ownerInjuryProbability` and consumes the events. An injury records `severity`, `kind`, `cause`, `recoveryDaysRemaining`, and `blockedCapabilities`, driving a deterministic immobile-then-convalescent recovery. `lat.md/livestock.md#Owner load and wellbeing` adds that sustained overload raises slips and injury risk; `lat.md/environmental-systems#Worker safety` says PPE lowers owner injury rolls.

## What the code does

- `src/farmbench/engine/owner-exposure.ts#appendOwnerExposure:53` appends a deduplicated, capped (`MAX_OWNER_EXPOSURE_EVENTS_PER_DAY = 20`) event; `#consumeOwnerExposure:79` deletes the seam at Night; `#ownerExposureHazard:111` returns a capped multiplier (`≤4`), `severityBoost` (0/1/2), `cause` and `kind` from the first unguarded event sorted by id.
- `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick:245` computes `exposure` (`:276`), rolls the injury only when `accumulated > 0 || fatigue > 0` (`:299`), with `probability = baseProbability × exposure.multiplier × ppeHazardFactor` (`:310-313`), and writes `severity`, `kind`, `cause`, `recoveryDaysRemaining: OWNER_RECOVERY_DAYS[severity]` and `blockedCapabilities: blockedCapabilitiesFor(exposure.kind)` (`:322-334`), then a `NOTICE-OWNER-INJURY` (`:336-346`).
- `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability:198`, `#slipRate:164`, `#OWNER_RECOVERY_DAYS:365` (7/21/45), `#OWNER_IMMOBILE_DAYS:372` (4/14/30), `#ownerInjurySeverity:379`, and `#isOwnerUnavailable:415` all exist as documented. `src/farmbench/engine/labor-system.ts#blockedCapabilitiesFor:194` maps the exposure kind to one capability (default `['heavy_machinery']`).
- **Recording gap:** `resolveOwnerExposure` (`owner-exposure.ts#149`) has exactly two callers tree-wide — `src/farmbench/tools/registry/operations.ts:517` (`bin_entry`) and `src/farmbench/tools/registry/labor.ts:837` (night chores from `assign_task`). `src/farmbench/tools/registry/field-work.ts` and the livestock tool files never append. So a seed-1 farm doing ordinary `harvest_field`/`spray_field`/`manage_livestock` work records **no** exposure: `ownerExposureHazard` returns `{multiplier:1, severityBoost:0}`, `cause` absent, and any rolled injury gets `blockedCapabilities: ['heavy_machinery']` regardless of the real work. PPE (`ppeHazardFactor`) cannot change those rolls.

## Runtime evidence (seed 1, real Night roll)

`probe1.ts` injected two unguarded `heavy_machinery` events (`EX-H-1`, `EX-H-2`) and raised fatigue before `end_phase` ×3. Output:

```
AFTER NIGHT ownerInjury {"unavailable":true,"sinceDay":1,...,"severity":3,"kind":"crush",
  "cause":"harvest_field","recoveryDaysRemaining":45,"blockedCapabilities":["heavy_machinery"]}
AFTER NIGHT status payload {...,"condition":"unavailable","recoveryDaysRemaining":45,
  "capacityMultiplier":0,"severity":3,"cause":"harvest_field","blockedCapabilities":["heavy_machinery"]}
AFTER NIGHT exposure consumed? undefined
AFTER NIGHT notices [{"code":"OWNER_INJURY","message":"Owner injured (harvest_field); W-owner bookings blocked, off-farm income stopped"}]
```

`probe2.ts` with one unguarded event produced severity 2 / `recoveryDaysRemaining 21`; with one chemical + one heavy event it produced severity 3 / `kind respiratory` / `cause spray_field`. All published fields were present. `probe5.ts` confirmed `activate_work_order` with `operatorId 'W-owner'` while injured returns `OPERATOR_EXHAUSTED {reason:'owner_unavailable'}`.

## Lock/unlock ledger

- Locked at the Night roll that fires: `W-owner` booking eligibility (`isOwnerUnavailable` → `true`), off-farm income, and any tool whose capability appears in `blockedCapabilities`.
- Unlock is *supposed* to be driven by `recoveryDaysRemaining → 0`; see stage 6 for why it never completes.

## Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md#High` finding **S2** records exactly this ("hazardous field/livestock work never records exposure"; only `operations.ts:517` and `labor.ts:837` call `resolveOwnerExposure`). The current source still has only those two callers, so S2 is **still-open**.
- `agent-readiness-v2/solo-diy-farmer/stage-4-daily-life.md:15` gives the same evidence and the same consequence: `severityBoost = 0` and `blockedCapabilities` defaults to `['heavy_machinery']`.
- `agent-readiness/findings-and-fixes.md` "what is confirmed working" lists `ppeHazardFactor` as a real scale; it is, but only on the two recording paths.
- `agent-readiness-v2/README.md` "FIXED since v1" list does **not** include owner-exposure recording; consistent with still-open.

**Classification:** guarded for the roll/publication/consumption; **unguarded** for "hazardous instructions are recorded as exposure" on normal field and livestock work.
