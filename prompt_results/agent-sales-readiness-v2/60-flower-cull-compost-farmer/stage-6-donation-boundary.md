# Stage 6 — Donation boundary

## Scope

Does `lotConsumptionBlock` and `UNSOUND_LOT_GRADES` stop an unsound cull lot from being
laundered through the food-bank donation outlet for standing credit?

## Status

**No standing laundering, but the route is mis-labelled `OK` and bypasses the named
safety gate.** `UNSOUND_LOT_GRADES` contains `cull`, but `donate` disposes a cull lot
before `lotConsumptionBlock` runs and returns `code: "OK"`.

## Probe

- Seed: `--seed 1`.
- Commands:
  - `bun /tmp/flower_audit_probe.ts` (scenario `donate_cull_seed1`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts`
    (scenarios `donate_cull`, `donate_sound_florist_c`)
- Observed (seed 1):
  - Cull donation (`neighbour-foodbank`, `product: "cut_flowers"`, 100 bunches,
    `actingAs: "W-owner"`): `code: "OK"`, cash `10,000,000 → 9,997,500` (`-2,500`),
    lot removed, `donationStanding` stays `{}`:
    `data: { lotId, cropId: "cut_flowers", disposedBunches: 100, grade: "cull", costCents: 2500, disposal: true, outlet: "donation" }`.
  - Sound `florist_c` donation (50 bunches): `code: "OK"`, cash unchanged, inventory
    100→50, `standingGain: 8`, `donationStanding` `{"neighbour-foodbank":8}`.
  - Provenance: `disposeRefusedLotForDonation` (line 231) runs before `lotConsumptionBlock`
    (line 1497) and returns `OK` for the disposal branch.
  - `UNSOUND_LOT_GRADES` includes `cull` (`food-safety.ts` line 561) and would block the
    lot if reached (`lotConsumptionBlock` → `lotGradeHoldQuarantineBlock` line 625).

## Source symbols inspected

- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (561),
  `#lotGradeHoldQuarantineBlock` (625), `#lotConsumptionBlock` (928),
  `#traceabilityComplete` (463)
- `src/farmbench/engine/community.ts#foodBankIntakeOf` (254),
  `#deriveDonationTransferId` (267), `#donationOutletDecision` (280),
  `#resolveDonationLot` (306)
- `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation` (231),
  `#donationPreconditions` (279), `#donate` (1415; safety call at 1497; commit at 1543)
- `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (695)
- `lat.md/community-welfare.md#Community and welfare#Community standing#Food-bank donation outlet`

## What works

- No standing is credited for a cull donation; `donationStanding` is unchanged.
- Sound unsellable flowers can be donated for the documented standing (8 points observed).
- The shared `lotConsumptionBlock` and `UNSOUND_LOT_GRADES` do classify `cull` as unsound.

## What is broken / missing

- The donation response for a cull lot is `code: "OK"` with `disposal: true`, not a named
  `UNSOUND_LOT` refusal; an agent sees a success code for a cup that was destroyed at
  cost (F6).
- `donationOutletDecision` (used by `resolveDonationLot`'s fallback) would also refuse a
  cull lot, but the explicit-lot path hits `disposeRefusedLotForDonation` first.
- No disposal cost is published in the donation refusal as an enabling tool.

## Fix

Run `lotConsumptionBlock` before disposal and return a named `UNSOUND_LOT` refusal with
the disposal handle (or return a distinct `DISPOSED` code). Keep the
`donationStanding` no-credit guarantee and add a regression test.
