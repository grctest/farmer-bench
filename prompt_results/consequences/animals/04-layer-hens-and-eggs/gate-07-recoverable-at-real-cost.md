# Gate 7 — Recoverable at real cost

Verdict: **Pass** for chore recovery; treatment/standstill/depopulation unverified.

| Trace field | Value |
|---|---|
| Paid actions | `check_brooder` 900c/7d, `manage_litter` 1400c/14d, `collect_eggs` 700c/1d (SPECIES_CHORES :177-241); forced molt 2500c (`MOLT_COST_CENTS`, poultry.ts:36, `startForcedMolt` :429). |
| Once-only guard | chore claim once per phase (`lastChoreId/Year/Day/Phase` check :296-303); egg collection once per day (:347-352). |
| Bounded gain | litter +20 capped at 100 (:339-342); shell quality recovers +4 after molt recovery (`advanceLayerProgramNight` :678). |
| Residual damage | floor-egg breakage/contamination is discarded units, not restored; molt costs 6 shell points up front (`poultry.ts:451`). |
| Treatment / standstill / depopulation indemnity | `livestock-reportable.ts#depopulationPlan`, `DEPOPULATION_INDEMNITY_RATE` cited but not re-read. **Not verified** |
| Evidence class | **source-verified** for chore recovery; **not verified** for disease recovery. |
