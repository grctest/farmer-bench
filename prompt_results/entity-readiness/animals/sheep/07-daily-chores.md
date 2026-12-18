# Stage 07 — Daily management chores (best and worst)

**Verdict: functional, with a Medium cost-parity defect between the two shear paths.**

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Care task catalog includes feed, water, bedding, clean, vaccinate, deworm, foot_trim, **shear**, inspect, vet, dispose | source-verified | `src/farmbench/engine/care.ts:17-35, 54-165` |
| Shear task publishes 1.5 h, 2,000¢ and a `growth` duty | source-verified | `care.ts:103-109` |
| Routine procedures admit sheep for castrate, tag_id, hoof_trim, dental and pen_cleaning | source-verified | `src/farmbench/engine/routine-husbandry.ts:46-109` |
| A routine procedure checks a same-tick duplicate claim before charging | source-verified | `routine-husbandry.ts:220-240` |
| `husbandry_task shear` takes the clip through the shared annual authority | source-verified | `src/farmbench/tools/registry/animal-care.ts:649-662` |
| `shear_wool` takes the same clip with no fee or crew-hour charge | source-verified | `src/farmbench/tools/registry/crop-animal-expansion.ts:445-470` |
| Direct chores are capped at 8 per phase, then charged overtime at the loaded wage | source-verified | `src/farmbench/engine/herd-work.ts:52-60, 128-190` |
| Skipped care is observable and recoverable: `careStatus` reasons and health penalty grow with days since feed/water/bedding/vet | source-verified | `care.ts:399-450` |
| The same care task cannot be claimed twice in a tick or a day | source-verified | `care.ts:478-514` |
| FAMACHA/drench/footbath/fly chores are priced engine actions | source-verified | `registry-livestock-parasites.ts` |
| A sheep-specific chore set exists (hoof check 1,600¢/60 d, parasite check 1,800¢/45 d) | source-verified | `lat.md/livestock-systems.md` §Species-specific husbandry; `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` |

## End-to-end trace

- **Exposed.** `husbandry_task`, `manage_livestock`, `perform_species_chore`, `manage_herd_work`, `assign_task`, `graze_paddock`, `move_herd`.
- **Reachable.** A herd plus cash for paid tasks; a qualified operator or the owner for herd work; a working water source for water.
- **Executed.** Tool → care/routine/herd-work engine → `recordCareTask`/`recordDirectHerdChore` → ledger → herd patch.
- **Effective.** Care tasks move reserves, health and the wool clip; chores consume crew hours.
- **Observable and recoverable.** `get_herd_status` publishes care-due reasons; a missed chore leaves a growing penalty rather than silently granting the benefit.
- **Settled and durable.** Care records are bounded (20) and stamped with year/day/phase.
- **Repeatable and economical.** The per-phase allowance plus overtime price means a second chore in the phase costs more, not nothing.

## Findings

### SHEEP-09 (Medium) — two shear authorities with different costs

`husbandry_task shear` is a care task with a published 2,000¢ cost and 1.5 crew hours (`care.ts:103-109`; charged in `animal-care.ts` before the clip). `shear_wool` is a separate registered tool that performs the same annual clip through the same `shearWool`/`applyWoolClip` authority with no fee, no crew hours and no per-phase allowance (`crop-animal-expansion.ts:445-470`). The annual gate is shared (good), but the agent will always prefer the free path, so the priced husbandry path is dead weight and the labour model is bypassed.

Fix: route `shear_wool` through the same care-task pricing and crew-hour accounting as `husbandry_task shear` (or remove one entry in favour of the other).
Positive scenario: both paths cost the same and consume the same crew hours. Negative scenario: neither path can mint a second clip in the same year (already true).

### Best practice / worst practice

- **Best:** daily feed and water checks, FAMACHA/FEC before drenching, 21-day footbath rotation, fly control before the season, annual shear, scrapie tagging, paddock moves with rest, and pen cleaning.
- **Worst:** skipped drench (barber-pole builds silently, 0.15 health/day), an empty waterer (`water_reserve_empty` reason and water health penalty up to 3/day), continuous grazing (rotation refused), a missed clip (flystrike band 0.4 and a lower fleece grade next year), and more than 8 chores in a phase (overtime charged).
