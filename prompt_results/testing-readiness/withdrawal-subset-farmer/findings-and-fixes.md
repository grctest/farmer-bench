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
- **Re-verified:** `livestock-movements.ts:264-271` computes `withdrawal` first, the evasion return at `:311-319` precedes the refusal at `:353-363`, and `registry-livestock-followups.ts:170-187` forwards `currentTick` (source-verified).
- **Fix assessment:** Valid as written, preferring the targeted in-branch check. Hoisting the withdrawal refusal above the standstill branch would change the refusal reason for reported moves (standstill currently wins at `:321-329`) and should be covered by a test if chosen.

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
- **Re-verified:** gate loop `livestock-cohorts.ts:1823-1836`; scoped removal `registry-livestock.ts:2875-2878`; `rawIds.length === head` is also enforced at `:2770` and `removeHeadAndValue` throws on non-unique/mismatched ids (`livestock-value.ts:171-186`) (source-verified).
- **Fix assessment:** Valid as written.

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
- **Re-verified:** the `RangeError` is at `livestock-health.ts:178-180`; `classifyToolError` maps any non-`FarmBenchValidationError` throw to `HARNESS_ERROR` at `tool-codes.ts:942-955` (source-verified). All tool callers pass `clock.ticks`, so this stays robustness-only.
- **Fix assessment:** Valid as written.

---

## New findings (enhancement pass)

## NEW-01 (Low) - Movement clear-flags are silently dropped instead of echoed at the tool boundary

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`
  (permit input built at lines 170-187; echo at 224-228);
  `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` (83-91),
  `#ignoredMovementArgs` (94-103); tool definition `src/farmbench/tools/livestock/livestock.ts`
  (`manage_livestock`, lines 88-97, no `inputSchema`); permissive validation
  `src/farmbench/runner/tool-validation.ts` (139-142)
- **Why:** `movementFollowup` builds the permit input from a fixed field list and forwards none of
  the clear flags (`quarantineCleared`, `withdrawalCleared`, `standstillCleared`, ...). Because
  `manage_livestock` declares no `inputSchema`, the dispatcher accepts those keys, but the only
  flag disclosed back is `certificateId` (handled separately at 156-157/224-228). The flags remain
  inert (the gate reads persisted state), so this is a trust-boundary disclosure gap, not a bypass:
  the agent is not told its argument was ignored, contrary to the flag list's
  "reported but never honoured" contract.
- **Exact fix:** forward the recognized clear flags from `input` into the `issueMovementCertificate`
  call so `ignoredMovementArgs` echoes them, or append them to the tool-level `ignoredArgs` beside
  `certificateId`. Add a dispatcher test for `manage_livestock action=movement` with
  `withdrawalCleared:true`.
- **Positive regression:** a movement during an active withdrawal with `withdrawalCleared:true` is
  refused and the result lists `withdrawalCleared` in `ignoredArgs`.
- **Negative regression:** a plain movement returns no `ignoredArgs`, and `certificateId` is echoed
  exactly once when supplied.

## NEW-02 (Low) - The `unreported` evasion branch bypasses movement head validation

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`
  (evasion return 311-319; head checks 331-351; `appendHerdMovement` head guard 128-130)
- **Why:** the standstill/evasion branch returns before the `head` checks (positive integer and
  `head <= herd.head`). `appendHerdMovement` only rejects a negative/non-integer head, so an
  `unreported:true` HPAI evasion can persist a movement row with `head: 0` or
  `head > herd.head` (an impossible movement record), and a negative head throws `RangeError`,
  which the boundary classifies as `HARNESS_ERROR` instead of a typed refusal. The reported
  movement path is validated; the evasion path is not.
- **Exact fix:** run the head validation before the standstill branch, or repeat it inside the
  evasion branch before `appendHerdMovement`, returning the same typed refusals.
- **Positive regression:** an `unreported:true` evasion with `head > herd.head` is refused with the
  "movement exceeds herd head" reason and appends no movement row.
- **Negative regression:** a valid evasion (`head <= herd.head`) still records the movement, the
  evasion marker and the fine.

## Enhancement pass summary

| Finding | Disposition | Note |
|---|---|---|
| F20-1 | Confirmed (Medium) | Evasion return precedes the withdrawal refusal (`livestock-movements.ts:311-319` vs `:353-363`) |
| F20-2 | Confirmed (Low) | Gate/removal share the caller subset (`livestock-cohorts.ts:1823-1836`; `registry-livestock.ts:2875-2878`) |
| F20-3 | Confirmed (Low) | `RangeError` -> `HARNESS_ERROR` (`livestock-health.ts:178-180`; `tool-codes.ts:942-955`) |
| NEW-01 | New (Low) | Clear flags not echoed at the tool boundary |
| NEW-02 | New (Low) | Evasion branch skips head validation |

Counts: confirmed 3, corrected 0, invalidated 0, new 2.
