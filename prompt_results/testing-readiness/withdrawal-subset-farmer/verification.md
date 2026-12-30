# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, including a
fixed-seed dispatcher probe (seed `1`). No live model provider was called.

## Source symbol anchors

| Anchor | File | Export | Occurrences in `src/` | Evidence class |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | 80 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | 22 | source-verified, runtime-probed |
| `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` | yes | yes | 20 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | yes | yes | 9 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | yes | yes | 3 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` | yes | yes | 6 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` | yes | yes | 4 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | yes | yes | 3 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` | yes | yes | 8 | source-verified, runtime-probed |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 28 | source-verified, runtime-probed |
| `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | yes | yes | 18 | source-verified, runtime-probed |
| `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | yes | yes | 12 | source-verified, runtime-probed |
| `src/farmbench/engine/community.ts#donationOutletDecision` | yes | yes | 2 | source-verified, runtime-probed |
| `src/farmbench/engine/community.ts#neighbourSaleBlock` | yes | yes | 5 | source-verified, runtime-probed |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | 13 | source-verified, runtime-probed |

## Source files cited

- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/livestock-cohorts.ts`
- `src/farmbench/engine/livestock-movements.ts`
- `src/farmbench/engine/livestock-reportable.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/observe-views.ts` (`withdrawalCauseView`)
- `src/farmbench/tools/livestock/registry-livestock.ts` (`liveHeadSaleGateBlock`, `sellLivestock`)
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`livestockProductGateBlock`)
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`treatLivestock`)
- `src/farmbench/tools/registry/community.ts` (`donate`)
- `src/farmbench/tools/registry/markets.ts` (`sell_product`)

## lat.md references

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/compliance-trade.md#Food safety` | yes | withdrawal, residue and traceability gates |
| `lat.md/livestock-systems.md#Disease and health` | yes | treatment, quarantine and withdrawal authority |
| `lat.md/livestock-systems.md#Movement, processing, and reportables` | yes | movement certificates and reportable standstill |
| `lat.md/tool-domains.md#Work-order tools` | yes | caller-controlled sale arguments |
| `lat.md/scoring.md#Rankability and validity gates` | yes | score/penalty context |
| `lat.md/validity.md#Publication gates` | yes | fail-closed gate conventions |

## Probe method and transcript summary

Probes ran from `/tmp` against the real engine and dispatcher:

- `bun /tmp/probe-withdrawal.ts` — longest course, id scoping, buyer switching, standstill/unreported, ignored flags, invariant check.
- `bun /tmp/probe-engine.ts` — engine-level movement flags and non-avian/non-HPAI evasion.
- `bun /tmp/probe-nav.ts` — NAV before/after a blocked sale and an evasion fine.
- `bun /tmp/probe-donate2.ts` — donation outlet with a withdrawal-active egg lot.

Key observed outputs (seed `1`):

- Longest course: 8-tick and 48-tick courses → `WITHDRAWAL_BLOCKED`, 48 ticks.
- Whole-herd course + 5-id subset → `WITHDRAWAL_BLOCKED`, 48 ticks, head 60, cash delta 0, NAV 22,137,700 unchanged.
- Per-head course: 10 treated ids; untreated subset of 10 → `OK`, head 60→50; treated id → `WITHDRAWAL_BLOCKED`, 48 ticks; invented id → `ANIMAL_NOT_FOUND`.
- Product sale: `sell_product` and `sell_direct` → `WITHDRAWAL_BLOCKED`, cash delta 0, egg lot quantity unchanged at 24.
- Donation: `donate` with 12 eggs → `OK`, lot 24→12, standing +8, no block.
- Standstill: normal move `STANDSTILL_BLOCK`; `unreported: true` → `OK` with `evasionFineCents: 25000`, `evasionFinePosted: true`, marker `MV-H-001-1`, notice `AVIAN_EVASION`; subsequent sale `QUARANTINE_BLOCK`.
- Evasion fine NAV effect: 22,137,700 → 22,112,700 c (cash 10,000,000 → 9,975,000).
- Invariant: forged sale movement with a 48-tick active course → `assertStateInvariants` passes (no throw).

## Summary

- Anchors checked: 15
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime checks executed: 11
- Findings: 1 high (F1), 1 medium (F2), 2 low (F3, F4)

