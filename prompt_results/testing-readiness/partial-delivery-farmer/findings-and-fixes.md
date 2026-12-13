# Findings and fixes - partial delivery

Ranked by severity; source-confirmed, runtime not re-probed.
Summary: **1 medium-high, 2 medium, 2 low**.

---

## F1 - MEDIUM-HIGH - `animalIds` subset narrows individual withdrawal while the product draw is herd-wide

**Evidence.** The dairy milk path first runs
`checkLivestockSaleAllowed(herd.id, herd.treatments, tick)` without ids
(`src/farmbench/tools/livestock/registry-livestock.ts:1631-1655`), then
`saleGateForHerd(herd, treatments, tick, rawIds)` with the caller's ids
(lines 1659-1668). Inside `saleGateForHerd`
(`src/farmbench/engine/livestock-cohorts.ts:1861-1873`) individual withdrawal is
checked only for listed ids, and animal-scoped group records are skipped when
they do not overlap the listed ids (lines 1828-1841). Copper poisoning stamps
individuals only and appends no herd treatment record when individuals exist
(`src/farmbench/engine/livestock-nutrition.ts:791-819`), so the first check
passes. The milk draw is then the herd bucket
(`registry-livestock.ts:1779-1798`), not a per-cow quantity.

**Fix.**
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`: when
  `animalIds` is supplied, still evaluate **every** active individual under
  withdrawal; if any unlisted animal is blocked, either refuse the sale or
  return the list so the caller can restrict the physical draw.
- `src/farmbench/tools/livestock/registry-livestock.ts` (milk path): compute
  `stockUnits` from the selected animals only, or require that the selection
  covers all cows contributing to the tank.
- `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`: always
  append the herd-level treatment record alongside individual stamps.

**Positive scenario.** Selling only genuinely untreated cows, with the tank
restricted to their milk, succeeds.

**Negative scenario.** `animalIds` listing clean cows while a copper-stamped cow
is under withdrawal returns `WITHDRAWAL_ACTIVE` and collects/dumps no milk.

---

## F2 - MEDIUM - movement certificate ignores individual withdrawal fields

**Evidence.** `issueMovementCertificate`
(`src/farmbench/engine/livestock-movements.ts:253-271`) checks withdrawal with
`checkLivestockSaleAllowed(herd.id, herd.treatments ?? [], currentTick)`. That
function only walks `TreatmentRecord[]` (`livestock-health.ts:201-245`) and
never reads `individuals[].withdrawalUntilYearIndex/Day`
(`livestock-cohorts.ts:741-752`).

**Fix.** In `issueMovementCertificate`, run the same individual-aware check as
`saleGateForHerd` with no id subset (or fold individual withdrawal into
`checkLivestockSaleAllowed`).

**Positive scenario.** A herd with no active withdrawal gets a certificate.

**Negative scenario.** A herd with only individual withdrawal stamps is
refused with the withdrawal reason and no movement row is appended.

---

## F3 - MEDIUM - residue probe ignores individual withdrawals

**Evidence.** `matchingWithdrawalActive`
(`src/farmbench/engine/food-safety.ts:77-102`) and `lotWithdrawalProbe`
(lines 138-160) call `herdWithdrawalActive` (lines 61-69), which reads only
`herd.treatments`. Individual stamps are invisible, so residue risk is
understated for copper-style exposures.

**Fix.** Have `herdWithdrawalActive` also consider active individuals'
`withdrawalUntil` fields (max of both sources), keeping the species-wide
fallback unchanged.

**Positive scenario.** A herd with a group treatment still raises residue risk.

**Negative scenario.** A herd with only individual stamps still raises residue
risk and blocks the lot.

---

## F4 - LOW - blacklist predicate runs after standing multipliers are computed

**Evidence.** `getBuyerStanding` computes `priceMultiplier`/`termsMultiplier`
(`src/farmbench/engine/buyer-standing.ts:143-148`) before
`buyerStandingBlock` is consulted (lines 163-176). Outlets call
`getBuyerStanding` and then `buyerStandingBlock` (e.g.
`src/farmbench/tools/registry/logistics.ts:1553-1554`,
`src/farmbench/tools/registry/markets.ts:1400-1401`).

**Fix.** Evaluate the persisted blacklist list/band first (a cheap
`isBuyerBlacklisted` predicate) and only then compute multipliers; keep the
existing `BUYER_SUSPENDED` envelope.

**Positive scenario.** A non-blacklisted buyer is priced as today.

**Negative scenario.** A blacklisted buyer returns `BUYER_SUSPENDED` with no
multiplier/quote in the payload.

---

## F5 - LOW - unreported standstill evasion defers the fine to a later sale

**Evidence.** `issueMovementCertificate`
(`src/farmbench/engine/livestock-movements.ts:298-358`) allows an `unreported`
HPAI move while under standstill, appends an evasion marker and returns
`allowed: true`. The 25,000c fine is posted only when a sale gate later reads
`movementEvasionFromHerd` (`livestock-sale-gate.ts:745-746`,
`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` line 94). A herd moved and never sold
never pays; the standstill order itself stays on the herd
(`orderStandstill`, `livestock-reportable.ts:201-269`,
`REPORTABLE_STANDSTILL_DAYS` 30).

**Fix.** Post the evasion fine at the movement that creates the marker (or add a
standing obligation), keeping the once-key so a later sale cannot double-charge.

**Positive scenario.** A lawful move under no standstill is free.

**Negative scenario.** An unreported HPAI-standstill move is recorded and fined
once, regardless of whether the herd is later sold.
