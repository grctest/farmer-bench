# Gate 7 - Recoverable at real cost

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: `rotate_pasture`/`graze_paddock` (rest),
  `perform_species_chore choreId=hoof_check|parasite_check`, `dip_footbath` or
  `manage_livestock action=footbath`, `manage_livestock action=minerals` with
  `sheep-mineral`, `manage_livestock action=call_vet|treat`, `cull_livestock`,
  `shear_wool`/`husbandry_task task=shear`, `manage_predation action=install|hygiene|dispose`.
- **Registration and availability predicate**: as Gate 1.
- **Handler**: as Gate 1.
- **Engine mutation and bounded gain**:
  - Rest: `restPaddockGrowth` decays parasites 0.95/day and recovers the ceiling only
    past 21 rest days; no cash.
  - Hoof check: 1,600c, +2 health, stamps `lastHoofCheck*` and a `foot_trim` care task
    (`SPECIES_CHORES`).
  - Parasite check: 1,800c, +3 health, stamps `lastParasiteCheck*` and a `deworm` task.
  - Footbath: 1,000c via `dip_footbath` (`src/farmbench/tools/registry/animal-care.ts`)
    or `manage_livestock action=footbath`
    (`src/farmbench/tools/livestock/registry-livestock-parasites.ts`); writes
    `parasiteProgramme.lastFootbath*`, clearing the wet-weather lameness penalty for
    `FOOTBATH_INTERVAL_DAYS` 21 and adding +1 health on the manage path.
  - Sheep mineral: consumes a `kg` `sheep-mineral` lot, adds inventory kg and +0.5
    health (`src/farmbench/engine/livestock-nutrition.ts#supplementMinerals`).
  - Vet: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` posts the fee and
    clears disease through a vet script.
  - Cull: `cull_livestock` is gated by `liveHeadSaleGateBlock` and settles the published
    cull value.
  - Shear: 2,000c via `husbandry_task` (`CARE_TASK_SPECS.shear`); `shear_wool` charges
    nothing (F5).
- **Scheduler/Night caller**: recovery effects land in the next Night tick (health, care
  ledger, paddock rest/regrowth).
- **Persisted state**: check stamps, footbath stamp, mineral kg, care tasks, treatment
  records, wool shear year.
- **Observation/alert**: due/missed chore rows resolve after the chore; copper withdrawal
  countdown persists until the treatment lapses; wool `daysSinceShear` resets after a
  stamped shear.
- **Recovery action**: listed above.
- **Buyer/disposal gate**: the sale gate stays closed during withdrawal/quarantine even
  after treatment; a cull is refused with the same codes.
- **Ledger/NAV settlement**: each paid action posts a balanced cash entry once; the
  recovery does not erase the persisted history (parasite load, copper stamps, mortality
  debt, fleece grade history).
- **Exact source symbol and evidence class**: symbols above are **source-verified**.

## Caveats

- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` guards only the *last*
  chore (`detail.lastChoreId === choreId && same year/day/phase`). Alternating
  `hoof_check` and `parasite_check` in one phase makes each eligible again, so the
  "one claim per chore per tick" intent is not enforced and health can be topped up
  repeatedly while paying each time (F9).
- A third `husbandry_task task=shear` inside one year pays the 2,000c care cost and stamps
  care but mints no wool (`applyWoolClip` returns `ALREADY_SHEARED` and the handler still
  returns `OK`). The paid `shear_wool` path refuses instead (F5).
- Copper recovery is time-based: no paid action shortens the 28-day withdrawal.

## Verdict

**PASS with caveats.** Every required recovery is reachable and charged, residual damage persists, and the sale gate re-reads the same persisted truth. The claim guard and the two shear paths are the defects.
