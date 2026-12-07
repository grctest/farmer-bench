# Stage 3 — Breeding windows

Goal: `manage_livestock action=breed method=natural|ai`,
`manage_livestock action=pregnancy_check`, `manage_livestock action=parturition`; verify
species windows, rebreeding delay, gestation units, heat/conception rolls, semen/tank
costs, scheduled birth identity and Night gestation advancement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `breedLivestock` in `registry-livestock-husbandry.ts:221` |
| Reachable | Pass | breedable species, open herd, age/condition gates |
| Executed | Pass (source) | `breedLivestock` sets bred state; `advanceHerdGestation` advances at Night (`livestock-tick.ts:787`) |
| Effective | Pass (source) | gestation from `BREEDING_WINDOWS`, not caller (`registry-livestock-husbandry.ts:245-252`) |
| Observable | Pass | due-in-days, pregnancy check, parturition rows |
| Settled/durable | Pass (source) | `daysBred` persisted; calving creates offspring |
| Repeatable | Pass | rebreeding voluntary wait; swine farrowing interval |

## Trace

- **Windows:** cow 450 d / 2.5 / 283 gestation, ewe 240 / 2.5 / 147, doe 240 / 2.5 / 150,
  sow 240 / 2.5 / 114 (`livestock-breeding.ts:43-46`).
- **Caller authority:** `gestationDays`, `sireBirthWeightKg` are listed in
  `ignoredBreedingArgs` and cannot shorten or lengthen calving
  (`registry-livestock-husbandry.ts:245-252`).
- **Night caller:** `advanceHerdGestation` in the livestock tick.
- **Loss:** `gestationLossProbability` is the live sire/dam risk read (0.01 baseline,
  penalties for thin dams, low health, disease, capped 0.25).
- **Source symbols:** `breedLivestock`, `breedingReady`, `advanceHerdGestation`,
  `gestationLossProbability`, `thiConceptionPenalty`.
- **Evidence class:** source-verified.

Verdict: **fully functional (source)**. Runtime: not re-probed.
