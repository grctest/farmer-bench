# Findings and fixes

Ranked by severity.

---

## F20-1 (Medium) — `unreported` standstill evasion skips the withdrawal gate

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`
  (standstill/evasion branch lines 272-330; withdrawal check lines 353-363);
  caller `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`
  (lines 170-187)
- **Why:** the function computes `withdrawal = checkLivestockSaleAllowed(...)`
  but the standstill branch returns `allowed: true` for an
  `unreported:true` HPAI movement on an avian flock **before** reaching the
  `if (!withdrawal.allowed)` refusal. A flock that is simultaneously under a
  reportable standstill and in treatment withdrawal can therefore be moved,
  bypassing the withdrawal obligation. The evasion marker and fine address the
  unreported move, not the withdrawal.
- **Exact fix:** in the evasion branch (before `return { herd: next, allowed: true, ... }`),
  add `if (!withdrawal.allowed) { return { herd, allowed: false, certificateId: null, reason: 'treatment withdrawal blocks movement', standstill: false, evasion: null, ignoredArgs }; }`
  or hoist the withdrawal refusal above the standstill branch so it applies to
  both reported and unreported moves. Keep the evasion marker for the
  standstill breach.
- **Positive regression:** a flock with an active HPAI standstill and an
  outstanding treatment withdrawal, moved with `unreported:true`, is refused
  with a withdrawal reason and no movement row is appended.
- **Negative regression:** the same flock with no withdrawal still records the
  unreported evasion and is fined at the next sale; a normal reported movement
  is unchanged.

---

## F20-2 (Low) — Per-id withdrawal safety depends on an implicit gate/removal coupling

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`
  (lines 1823-1836) and `src/farmbench/tools/livestock/registry-livestock.ts`
  (`removeHeadAndValue(..., { animalIds: rawIds })` at lines 2875-2878)
- **Why:** the gate skips a treatment course whose `animalIds` do not intersect
  the caller subset. That is only safe because the same subset is what the
  removal consumes. Nothing at the gate enforces that the caller will remove the
  same ids; a future outlet that passed `animalIds` to the gate but removed by
  head count would ship treated animals while the gate reported `OK`.
- **Exact fix:** make the coupling explicit by having the sale result carry the
  `removedAnimalIds` and asserting it equals the gated subset, or pass the same
  resolved subset object to both the gate and `removeHeadAndValue` from one
  helper.
- **Positive regression:** a scoped sale returns `removedAnimalIds` exactly
  equal to the ids that cleared the gate.
- **Negative regression:** an unscoped sale (whole herd) behaves as today.

---

## F20-3 (Low) — `withdrawalTicksRemaining` throws a harness-class error on bad tick

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`
  (lines 178-180); classifier `src/farmbench/tools/tool-codes.ts#classifyToolError`
  (lines 942-955)
- **Why:** a non-integer or negative `currentTick` throws `RangeError`, which the
  boundary labels `HARNESS_ERROR`. `currentTick` comes from the clock on real
  paths, so this is a robustness issue only, but a typed `ToolInputError` would
  keep agent-facing failures out of the harness class.
- **Exact fix:** throw `ToolInputError` for the caller-facing tick validation, or
  clamp non-negative integers and assert internally.
- **Positive regression:** a direct call with `currentTick: -1` returns a typed
  validation failure rather than a harness fault.
- **Negative regression:** a valid tick returns the same remainder.
