# Stage 6 - Donation boundary

- **Lens:** do `lotConsumptionBlock` and `UNSOUND_LOT_GRADES` stop an unsound cull lot from being laundered through the food-bank donation outlet for standing credit?
- **Fixed seed:** `--seed 1`
- **Probe command:** `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts` (scenarios `donate_cull`, `donate_sound_florist_c`) and `.../probes/flower-probe5.ts` (scenario `donate_stale_sound_label_over_cull_snapshot`)
- **Observed ledger delta (seed 1):** cull donation -> `OK` with `disposal: true`, cash `-2,500`, whole lot removed, **no standing change**. Sound florist_c donation -> `OK`, cash `0`, inventory `100 -> 50`, `donationStandingPoints` `{} -> {"neighbour-foodbank":8}` (`standingGain: 8`).
- **Verdict:** `works` - an unsound cull cannot buy standing. Two `silent default` / UX caveats below.

## Intent in the docs

`lat.md/community-welfare.md#Food-bank donation outlet` says product gifts resolve a lot and pass the shared state-derived safety gate in `lotConsumptionBlock` (hold, residue, traceability and soundness), that receipts are keyed by `deriveDonationTransferId`, and that donated standing is neutralized in `scoring.ts#environmentalQualityBreakdown` so a gift books no NAV credit. `lat.md/compliance-trade.md#Food safety` says the shared `lotConsumptionBlock` is reused by the food bank "so a held or unsound lot cannot be laundered through a gift".

## What the code does

- `src/farmbench/engine/community.ts#donationOutletDecision` calls `food-safety.ts#sharedOutletLotBlock(lot, clock, 'donation')` and returns `refusedLotDisposal(block)`.
- `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` -> `#lotConsumptionBlock` -> `#lotGradeHoldQuarantineBlock`; `#UNSOUND_LOT_GRADES` contains `cull`, so a cull lot is `UNSOUND_LOT`.
- `src/farmbench/tools/registry/community.ts#donate` resolves the lot with `community.ts#resolveDonationLot`, derives `#deriveDonationTransferId`, checks `donationPreconditions`, then calls the local `disposeRefusedLotForDonation` (lines 226-265). For a flower lot whose persisted sale grade is `cull`, that calls `flower-enterprise.ts#disposeFlowerLot` for the whole lot at `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` (25c), posting `losses` debit / `cash` credit, and returns `OK` with `disposal: true`.
- `#commitDonation` writes `foodBank intake donations` and the standing points; it is only reached when the disposal helper returned null.

## Probe evidence

| Scenario | Call | Result |
|---|---|---|
| `donate_cull` | `donate{neighbourId:'neighbour-foodbank', product:'cut_flowers', quantity:50, lotId:cull, actingAs:'W-owner'}` | `OK`, `disposal:true`, `outlet:'donation'`, cash `-2,500`, lot removed, standing unchanged |
| `donate_sound_florist_c` | same with florist_c lot | `OK`, cash 0, inventory `100 -> 50`, standing `+8` |
| `donate_stale_sound_label_over_cull_snapshot` | `lot.grade='florist_a'`, snapshot `cull` | `OK`, standing `+8` - the cull snapshot is not consulted |

## What works

- An unsound cull lot never earns donation standing: the disposal path runs before `commitDonation`, and the probe shows no `donationStandingPoints` change.
- Donated standing is persisted with an engine-derived transfer id (`donation-<year>-<day>-<neighbour>-<sourceId>`) so a replayed gift cannot mint a second gain.
- A sound florist_c lot is accepted, debits inventory, and grants bounded standing (8 points), which `scoring.ts#environmentalQualityBreakdown` neutralizes for NAV.

## What is broken or missing

1. **A refused donation returns `OK`.** The agent sees success plus a `disposal` payload; nothing in `code` says the gift was refused and the lot destroyed at cost. This is a `notice-only`-style result shape for a real refusal.
2. **The cull lot is disposed before the intake-cap and safety checks.** A cull `donate` call destroys the lot and charges cash even when the food-bank window is full; the cap refusal would never be seen.
3. **Whole-lot disposal on a partial request.** `quantity: 50` destroyed and billed for all 100 bunches (same defect as Stage 3).
4. **Latent grade-source laundering.** `disposeRefusedLotForDonation` and `lotConsumptionBlock` both read `lot.grade` first; a lot whose snapshot is `cull` but whose stamp is `florist_a` donates for +8 standing (probe). No current writer diverges the two, but the reader should take the worst grade.

## Fixes

- Return a distinct refusal code (`LOT_REFUSED`) with `disposal` instead of `OK` when the donation exits through disposal.
- Run the intake-cap check before disposal so a refused gift does not destroy inventory.
- Honour the requested `quantity` in `disposeFlowerLot`.
- Resolve the donation grade with `worstGrade([lot.grade, flowerQuality.grade])` (see Stage 2 fix).

## Symbols inspected

`src/farmbench/engine/community.ts#donationOutletDecision` · `#resolveDonationLot` · `#deriveDonationTransferId` · `#foodBankIntakeOf` · `#resetFoodBankIntake` · `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` · `#sharedOutletLotBlock` · `#UNSOUND_LOT_GRADES` · `#lotGradeHoldQuarantineBlock` · `#refusedLotDisposal` · `src/farmbench/tools/registry/community.ts#donate` · `disposeRefusedLotForDonation` · `donationPreconditions` · `commitDonation` · `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` · `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` · `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
