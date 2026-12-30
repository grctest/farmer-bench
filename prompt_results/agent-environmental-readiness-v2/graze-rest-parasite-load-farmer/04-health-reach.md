# Stage 4 — Health reach (load consumed by the herd tick)

**Question:** does the load change intake, condition or health through the
herd tick, or is it stored but never consumed?

**Evidence classes:** `source-verified` + `runtime-probed`
([probe-health-reach.seed1.out](probes/probe-health-reach.seed1.out))

## Verdict: the dead seam is fixed — the load is consumed

`parasiteLoadForHerd` (`src/farmbench/engine/livestock-husbandry.ts:993`)
resolves the herd's paddock (`herd.paddockId`, falling back to
`herd.housingId` when it names a paddock) and turns the persisted load into:

| Engine output | Formula (at `load = 0.8`) | Consumed by |
|---|---|---|
| `intakeFactor` | `1 - 0.25*load` → `0.8` | `effectiveYieldMultiplier`, `gainMultiplier`, `parasiteLossCents` |
| `healthPenaltyPerDay` | `load * 0.3` → `0.24` | `dHealth` → `adjustedHealthPct` |
| `fecTargetEpg` | `load * 1500` → `1200` | `PADDOCK_PARASITE_LOAD` notice + `HERD_ATTRITION` message |
| `mortality` term | `load * PARASITE_CONSEQUENCE_MORTALITY_SHARE` (0.0001) | `dMortality` |

`src/farmbench/engine/livestock-tick.ts` reads `parasiteLoadForHerd` at line
876 and uses it in:

- intake/gain/yield multipliers (lines 916–948),
- `dHealth = discipline.healthPenalty + parasite.healthPenaltyPerDay` (line 949),
- `parasiteLossCents` (line 903) inside `realizedLossCents` (line 912),
- `consequenceMortality` (line 982),
- the `PADDOCK_PARASITE_LOAD` notice on load `>= 0.3` (line 967) and the
  `HERD_ATTRITION` notice (line 955).

### Runtime confirmation

From a real `move_herd` → `graze_paddock(days: 7)` production path
(`load 0.35`), one real night tick through `createLivestockSystem`:

```json
"reachable": {"paddockLoad": 0.35, "intakeFactor": 0.913, "healthPenaltyPerDay": 0.11, "fecTargetEpg": 525},
"reachableAfterNightTick": {
  "healthPct": 99.89, "realizedLossCents": 870,
  "parasiteNotice": "H-002 paddock P-1 parasite load 0.35: FEC target ~525 epg, then manage_livestock action=drench"
}
```

Isolated 0.8-load stress tick against a clean 0.0 control:

| Arm | healthPct | realizedLossCents | conditionScore |
|---|---|---|---|
| clean | 100 | 0 | 5 |
| loaded 0.8 | 99.76 | 2000 | 5 |

`healthDebitPerNight: 0.24`, `loadReachesHealth: true`,
`loadReachesRealizedLoss: true` (`probe-health-reach.seed1.out`).

A herd with no `paddockId` resolves `paddockId: null, load: 0` — the link is
strictly the persisted paddock assignment, so a herd can never be affected by
a paddock it is not standing on.

## What is still missing for an agent

1. **Condition score did not move on a single tick** (`conditionScore` stayed
   `5` in both the clean and 0.8-loaded one-night arms). Condition moves through
   `herdSufficiency` on a slower feed-deficit timescale; at a single night the
   load shows up in health and realized loss but not condition. The lens says
   "intake, condition or health" — two of the three respond.
2. **No direct NAV write for load.** `computeNav` has no parasite bucket; the
   load reaches NAV only indirectly via healthPct (in
   `livestockNavValueCents`) and via realized loss/head loss. That is the
   intended chain and it works (Stage 5).
3. **Drench cannot clear the source.** `drenchEfficacy`
   (`livestock-husbandry.ts:942`) only changes the herd's INTRA-herd programme
   (health `+ efficacy*2`, `drenchPlanId`, 48-tick withdrawal); the paddock's
   `parasiteLoad` is never touched. An agent that follows the notice's advice
   ("FEC target ~N epg, then manage_livestock action=drench") can never lower
   the paddock load — only rest and the 0.95 decay can.

## Outcome

**Supported.** The previously-flagged "stored but never consumed" seam is
live: load reaches intake, health, realized loss, mortality and NAV. The
remaining gap is on the remedy side (drench ≠ paddock clearance), not the
consumption side.
