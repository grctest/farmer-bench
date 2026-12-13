# Findings and fixes - withdrawal subset

Ranked by severity; source-confirmed, runtime not re-probed.
Summary: **1 medium-high, 1 medium, 2 low-medium, 1 low**.

---

## F1 - MEDIUM-HIGH - `animalIds` subset clears individual withdrawal while milk is drawn herd-wide

**Evidence.** Dairy milk path:
`checkLivestockSaleAllowed(herd.id, herd.treatments, tick)` without ids
(`src/farmbench/tools/livestock/registry-livestock.ts:1631-1655`), then
`saleGateForHerd(..., rawIds)` (lines 1659-1668). In `saleGateForHerd`
(`src/farmbench/engine/livestock-cohorts.ts:1828-1873`) animal-scoped records
outside the listed ids are skipped and individuals outside the listed ids are
not checked. Copper poisoning with tracked individuals stamps only
`individuals[]` and adds no herd treatment record
(`src/farmbench/engine/livestock-nutrition.ts:791-819`). The collected milk is
the herd bucket (`registry-livestock.ts:1779-1798`).

**Fix.**
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`: always evaluate
  all active individuals; a subset may select which animals are sold, never
  which animals are checked.
- `src/farmbench/tools/livestock/registry-livestock.ts`: draw only the selected
  cows' milk when a subset is accepted.
- `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`: append the
  herd-level treatment record alongside individual stamps.

**Positive scenario.** A clean herd collects milk normally.

**Negative scenario.** Listing clean ids while a treated cow is under
withdrawal returns `WITHDRAWAL_ACTIVE` and no milk is collected from the
treated cow.

---

## F2 - MEDIUM - individual withdrawals invisible to the shared residue and movement gates

**Evidence.**
- `herdWithdrawalActive` (`src/farmbench/engine/food-safety.ts:61-69`) reads only
  `herd.treatments`, so `matchingWithdrawalActive` (lines 77-102) and
  `lotWithdrawalProbe` (lines 138-160) miss `individuals[].withdrawalUntil*`.
- `issueMovementCertificate`
  (`src/farmbench/engine/livestock-movements.ts:264-271`) uses
  `checkLivestockSaleAllowed`, which also reads only `herd.treatments`
  (`livestock-health.ts:201-245`).

**Fix.** Fold individual withdrawal into `herdWithdrawalActive`
(`max` of group and individual remainders) and reuse it in the movement
certificate path; keep the species-wide fallback for untraceable lots.

**Positive scenario.** Group-record withdrawal still blocks and raises residue
risk.

**Negative scenario.** A herd whose only active withdrawal is stamped on
individuals still blocks the sale/movement and raises residue risk.

---

## F3 - LOW-MEDIUM - no invariant backstops a withdrawal sale

**Evidence.** `assertStateInvariants`
(`src/farmbench/engine/state/invariants.ts:121-171`) calls `assertLivestock`
(`src/farmbench/engine/state/invariants-livestock.ts:328`), which validates
reserve quantities, health bounds, sow caps, vaccination records and depth, but
there is no check tying a sale/transfer row to an active treatment window. The
only enforcement is the sale gate, so any gate bypass (F1) produces a
structurally valid state.

**Fix.** Add a livestock invariant that a movement row of kind `sale`/`transfer`
cannot be dated inside an active `herd.treatments` withdrawal window without a
withdrawal-clear evidence record; compare `yearIndex*365 + day` with
`startedTick/4 + withdrawalTicks/4`.

**Positive scenario.** A sale after the course completes passes.

**Negative scenario.** A state produced by a subset bypass fails the invariant.

---

## F4 - LOW - standstill evasion fine is deferred to a later sale

**Evidence.** `issueMovementCertificate`
(`src/farmbench/engine/livestock-movements.ts:298-357`) allows an `unreported`
HPAI standstill move and persists an evasion marker. The 25,000c fine
(`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`,
`src/farmbench/engine/livestock-sale-gate.ts:94`) is posted only when a later
sale gate reads the marker (lines 345-454, 745-746).

**Fix.** Post the fine when the evasion marker is created (or record a standing
obligation), keeping the once-key so a later sale cannot charge twice.

**Positive scenario.** A lawful move under no standstill is free.

**Negative scenario.** An unreported HPAI-standstill move is fined once even if
the herd is never sold.

---

## F5 - LOW - scoped movement does not record the moved animal ids

**Evidence.** `movementFollowup`
(`src/farmbench/tools/livestock/registry-livestock-followups.ts:167-197`) parses
`animalIds` into a scope and uses its length as the default head, but passes no
ids to `issueMovementCertificate`, whose movement row has no `animalIds`
(`src/farmbench/engine/livestock-movements.ts:381-394`; `appendHerdMovement`
supports ids at lines 157-159).

**Fix.** Pass the scoped ids into `issueMovementCertificate` and persist them on
the movement row (bounded by the existing 500-id cap).

**Positive scenario.** A batch movement records no ids as today.

**Negative scenario.** A scoped movement records exactly the listed ids, so a
chain audit can trace them.
