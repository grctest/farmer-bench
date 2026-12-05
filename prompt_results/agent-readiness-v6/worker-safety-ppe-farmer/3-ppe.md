# Stage 3 — PPE

Gate verdict: **Partially functional** (source-verified). Purchase and hazard
effect are live; stock authority has edge defects.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `buy_ppe ppeId quantity` | compliance order 97, M/A/E | `buyPPE` | stock line += qty | Night rolls (below) | extendedSystems.labourCompliance.ppe | costCents only in response | equipment debit / cash credit | tools/registry/compliance.ts:871-897; engine/labour-compliance.ts:466 `buyPPE` | source-verified | Partial |
| Hazard factor | — | `ppeHazardFactor` strongest usable line | — | worker roll, owner roll, machinery hazard, dispatcher exposure | derived from stock | get_labour_compliance_status.ppeHazardFactor | — | engine/labour-compliance.ts:173 | source-verified | Pass w/ notes |
| Spray gate | activation | `sprayPPEStocked` (applicator_respirator ≥1 usable) | rejects binding | — | stock | PPE_REQUIRED + enablingTool buy_ppe | — | registry-work-order-activation.ts:528; labour-compliance.ts:193 | source-verified | Pass |

## Trace

- **Item authority:** `PPE_PROFILES` (labour-compliance.ts:132–159) is the
  closed catalogue: respirator 4,500c/0.5, gloves 1,200c/0.8, goggles
  900c/0.85, hearing 1,500c/0.9, applicator_respirator 6,500c/0.35,
  cut_gloves 2,800c/0.6. `buyPPE` rejects unknown id / non-safe-integer /
  qty<1 with `VALIDATION_ERROR` (483–489) — integer stock enforced (cost is
  `costCents * quantity`, 495). Tool handler passes
  `numberArg(input,'quantity',1)` (compliance.ts:885): a fractional quantity
  like 1.5 reaches the engine and is rejected (no silent rounding) — pass.
- **Line cap quirk:** `stock.length >= MAX_PPE_LINES (12)` rejects (492–494)
  *before* the existing-line merge (499–507). With only six profiles the cap
  is unreachable in normal play (max six lines) — dead guard, Low.
- **Usable quantity:** `usablePPEQuantity` = min(floor(qty), max(1, employed))
  (167–170). With zero employed hands the floor is 1, so an owner-only farm
  still gets the full factor from a single unit — defensible (owner is the
  worker) but undocumented in the tool description. Over-stock beyond crew
  size is charged at full price with no warning in the response (only
  `costCents` returned, compliance.ts:892; `usefulQuantity` computed by the
  engine at 520 is dropped by the handler). Medium: agent cannot learn the
  waste from the buy response; `ppeStatus` allocation is visible only via
  the status tool.
- **Strongest-stock factor:** `ppeHazardFactor` takes the minimum profile
  factor over usable lines (173–184), clamped later in rolls
  (`safetyIncidentRate` clamps 0.2–1, engine/safety-system.ts:16;
  ergonomic clamp 33). Live consumers verified by grep:
  worker Night roll via `ppeStatus(state).factor`
  (labor-system.ts:246 in `rollInjury`), owner roll
  `baseProbability * exposure.multiplier * ppeHazardFactor(state)`
  (labor-system.ts:411), machinery hazard
  (engine/machinery-system.ts:438–439), dispatcher owner-exposure guard
  flag (dispatcher.ts:245), activation machine-PPE gate
  (registry-work-order-activation.ts:508). **Effective pass** — bought PPE
  measurably changes Night injury draws for workers, owner, and machinery.
- **Settlement:** equipment debit / cash credit balanced pair (508–516),
  cash re-derived from ledger (526). NAV: PPE stock is not a scored asset
  (no scoring consumer found for labourCompliance.ppe; scoring reads herd/
  inventory/ledger — grep source-verified in scoring.ts for valueCents
  herds). PPE is a sunk cost in NAV terms; protection value arrives only via
  avoided injuries. Acceptable, note in stage 7.
- **Description drift:** buy_ppe description (compliance.ts:879) lists five
  items and omits `cut_gloves` (flower-cut gate, labour-compliance.ts:202).
  Low.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (three live roll
consumers + spray gate) · Observable — partial (response drops
usefulQuantity; ppeStock:0 bug is stage 1) · Settled ✓ · Repeatable ✓
(re-buy merges into existing line).
