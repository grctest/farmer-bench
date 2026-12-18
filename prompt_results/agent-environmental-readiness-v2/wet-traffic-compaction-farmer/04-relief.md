# Stage 4 — Relief

**Lens question:** do tillage, freeze-thaw and rooting relieve the documented share of
compaction, and does a deep ripping pass bind to a real work order?

## Design intent (docs)

- `lat.md/crops.md#Tillage strategy and field plans` — `TILLAGE_POLICIES` publishes fuel,
  erosion, residue and **compaction** multipliers; `applyFieldOperationCompletion` applies
  residue retention and scales compaction on till passes; residue and compaction effects
  also settle per tick without a till pass.
- `lat.md/environmental-systems.md#Night-bound inspection and advisory separation` —
  "persisted carryover" is distinguished from the advisory projection across the year
  boundary.
- `lat.md/enterprise-economics.md` — the soil-grading factor multiplies class × compaction
  × stone × a **rooting-depth** factor × lime status.

## Source evidence (source-verified)

- **Tillage relief:** `src/farmbench/engine/crop-operations.ts:1898-1956` —
  `compactionRetention = min(1, 0.7 - seedbedQuality*0.15 + (1-conditionFactor)*0.15)`; a
  deeper verified pass divides retained compaction by `depthFactor`; the effective
  retention is scaled by `tillagePolicyFor(field).compactionFactor`. Policy multipliers
  live in `src/farmbench/engine/tillage-policy.ts:19-47` (1.0 conventional down to 0.7),
  and a per-tick relief helper is at `:149`.
- **Deep ripping binds to a real order:** `src/farmbench/tools/registry-work-orders.ts:480-546`
  validates `workingDepthCm` (5–60 cm) and `shankSpacingCm` (15–120 cm) against
  `MACHINE_PHYSICS_BOUNDS` and stamps a `kind: 'deep_till'` effect; the till completion
  handler reads it (`crop-operations.ts:1914-1950`) and lowers `deepCompaction` by
  `(1 - 0.55 * deepRelief)` while raising `rootingDepthCm` to `60 + deepRelief*60` cm.
  `state-seams.md:27` confirms the bounds are enforced at booking.
- **Rooting relief:** `src/farmbench/engine/soil-grading.ts:538-546` —
  `rootingFactor = 1 - deepCompaction*0.08 + (rootingDepthCm - 60)*0.0005`, clamped
  [0.85, 1.05], inside `soilGradingQualityFactor`; the same value is read at harvest
  (`crop-completion-harvest.ts:921-926`) and in observation (`observe-views.ts:3178-3183`).
- **Freeze-thaw / annual carry — advisory only:**
  `src/farmbench/engine/soil-grading.ts:143` `DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`,
  `:150-207` `deepCompactionCarryover` clamps a flat 10%/year reduction using absolute
  ordinals. Its **only** caller is `src/farmbench/engine/observe-alerts.ts:2790-2819`
  `deepCompactionCarryoverAlerts`, which emits a notice. A search of all `src/farmbench`
  shows `deepCompaction` is written only by the till completion handler — there is no
  year-rollover writer applying `carried` back to `field.deepCompaction`. The alert even
  labels `settlementInput: true` (`:2818`) although no settlement path consumes the value.

## What works

Tillage is a real relief lever: a fresh implement and a deeper, verified pass leave less
compaction, no-till/reduced systems carry their published multipliers, and cover-crop
rooting plus residue accrue through the same persisted seams. A deep-rip pass is a
validated, bound work order whose completion lowers subsoil compaction and extends rooting
depth, and that rooting depth genuinely lifts the yield factor.

## What is broken or missing for an AI agent

- **Finding F4 (Medium):** freeze-thaw/annual relief is notice-only. The 0.9/year carryover
  is computed and disclosed but never written to state at the 365-day boundary, and no
  winter soil temperature drives it. For the lens ("relief is earned") the multi-year
  relief leg is therefore advisory, and the `settlementInput: true` label is misleading.
- There is no tool that lets the agent *observe* the applied annual relief as a state
  change; the alert points at `get_soil_report`, which does not disclose deep compaction
  (F6).
- Deep ripping's relief is wired, but the prompt's scope guardrail forbids changing
  physics constants, so the 0.55 deep-relief coefficient and 60 cm rooting cap are reported
  as-is, not tuned.

## How to fix

F4: apply `deepCompactionCarryover(...).carried` to `field.deepCompaction` in the year
rollover/clock-advance path (so the relief is a real state mutation), drive the persistence
fraction from observed winter minimum soil temperature instead of a flat 0.9, and change
the alert's `settlementInput` flag to reflect whether a settlement reader consumes it.
F6: point the enabling tool at a readout that actually returns the value.

## Verdict for this stage

**Tillage/deep-rip/rooting relief works; annual freeze-thaw relief is advisory-only** —
a genuine gap in the "until relief is earned" half of the lens.
