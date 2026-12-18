# Findings and fixes - pit-overflow and carcass farmer

Ranked by severity. No Critical or High findings. Each finding carries an evidence class, the exact source location, the fix, and a positive/negative regression pair.

## F-25-04 - Medium - The documented `enableDisposalCompounding` run flag is never read; compounding is always on

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#ExtendedSystemsState.enableDisposalCompounding` (line 48) is declared but has no reader. `#advanceDisposalCompounding` (1658-1772) does not consult it, and `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` (42-47) calls it unconditionally from `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 176). The only other reference is validation at `src/farmbench/engine/state/invariants-extra.ts` lines 2738-2741.
- **Why:** `lat.md/livestock-systems.md` (Disposal compounding and pen recovery actions) states compounding is gated by the flag and that "off uses the flat dispose path", and the preview is described as keeping standard runs visible without posting. With no reader, a run that sets the flag to false still posts the compounding charge, and the flag is dead configuration. The current single ruleset is `realism_v1`, so this is latent today, but the published contract and the code disagree.
- **Exact fix:** in `advanceDisposalCompounding`, early-return `state` when `state.extendedSystems?.enableDisposalCompounding === false` (keep today's default-on behaviour when the field is absent), or if the intended default is off, gate on `=== true` and set the flag in the realism ruleset resolution (`src/farmbench/engine/run-config.ts#resolveRunConfig`). The preview path (`disposalCompoundingPreview`) should stay ungated so the clock is always visible.
- **Positive regression:** a state with `enableDisposalCompounding: false` and stale dead stock advances one Night and posts no fine, no complaint and no outbreak; the preview still reports `DISPOSAL_DUE` with the would-be charge.
- **Negative regression:** the same state with the flag `true` (or absent) posts exactly one capped charge per night and the second Night charges more as `daysLate` grows.

## F-25-01 - Low - Overflow fine bypasses `payOrAccrue`, so it can drive cash negative instead of accruing

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` lines 590-599 call the local `pay(...)` helper, which posts the full debit to `fines` and credits `cash` with no cash clamp (252-298). Compare `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` lines 1693-1699, which uses `payOrAccrue`.
- **Why:** a cashless farm that overflows is charged 12,000c (pit) into negative cash instead of booking the uncovered remainder to `accounts_payable`. That is inconsistent with the other Night environmental charge and can trip the `persistent_negative_cash` bankruptcy path from a single overflow. The ledger stays balanced and the invariant holds, so it is a policy inconsistency, not corruption.
- **Exact fix:** replace the `pay(next, ...)` call for the overflow fine with `payOrAccrue(next.ledger, clock, \`Manure storage overflow: ${facility.id}\`, 'fines', MANURE_STORAGE_KINDS[facility.kind].overflowFineCents)` and update `finance.cashCents` from the returned ledger, mirroring `advanceDisposalCompounding`.
- **Positive regression:** farm with 1,000c cash and a full pit: cash goes to 0, 11,000c lands in `accounts_payable`, and the ledger balances.
- **Negative regression:** farm with sufficient cash: cash drops by exactly 12,000c and no payable is created.

## F-25-02 - Low - Overflow mark clears at 90% capacity, so a refill from 90-100% posts no second fine

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` lines 618-623 (mark deleted when `levelKg <= capacityKg * (1 - MANURE_PROVISIONAL_FREEBOARD_PCT)`), with the fine guard at 590-617.
- **Why:** the freeboard percentage is an alert/safety bound, but it also defines the overflow episode. Hauling from 100% to 92% clears nothing (still above 90%), but hauling to 89% clears the mark; a refill from 92% to 100% after a haul to 92% is not charged again even though capacity is crossed again. The charge is thus "once per below-90% excursion", not "once per capacity crossing" as the prompt's stage-1 intent states. This under-charges an accumulation agent, so it is a Low integrity gap.
- **Exact fix:** decouple the episode key from the freeboard constant: clear the mark when the facility is no longer at capacity (`levelKg < capacityKg - epsilon`) rather than below the freeboard band, or key the mark on a persisted `overflowEpisodeId` that increments whenever `levelKg` drops below capacity and later reaches it again. Keep the 90% threshold for the near-capacity alert only.
- **Positive regression:** full pit -> haul to 92% -> refill to full: a second overflow fine is posted for the new crossing.
- **Negative regression:** continuously full pit across ten Nights: exactly one fine, one notice.

## F-25-03 - Low - Mass conservation is skipped when `massLedger` is absent

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` lines 338-339 (`if (ledger === undefined) return;`).
- **Why:** facility levels are checked structurally without the ledger, but the conservation identity (`levelKg == filled - applied - hauled - windrowFeed - clampLoss`) cannot be checked. Every facility registered through the tool gets a ledger (`registerManureFacility` line 387), so this is a fail-open only for a restored or hand-built seam; the hub would accept it silently.
- **Exact fix:** when `storage.facilities.length > 0` and `storage.massLedger === undefined`, throw `TypeError('manure storage requires a mass ledger when facilities exist')` instead of returning; keep the early return only for a storage seam with no facilities.
- **Positive regression:** state with one facility and no ledger fails the invariant at the phase boundary.
- **Negative regression:** a registered facility with its ledger continues to pass; a storage seam with zero facilities and no ledger stays valid.
