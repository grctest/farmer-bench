# Gate 7 — Recoverable at real cost

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Paid actions | `hoof_check` 1600c/60d, `parasite_check` 1800c/45d (SPECIES_CHORES:199-212); rest days (free time, opportunity cost); sheep-mineral; vet; shear (annual); cull. |
| Once-only guard | chore once per phase (`lastChoreId/Year/Day/Phase`, species-husbandry.ts:296-303); shear once per year (animal-enterprises.ts:281-283). |
| Bounded gain | chore health deltas 2/3; parasite decay from rest (`PARASITE_DECAY_PER_REST_DAY` 0.95). |
| Residual damage | overgrazed pasture ceiling is permanently reduced per bout (0.9×) unless recovered by extra rest; copper stamps persist. |
| Penalty remediation | `applyPenRemediation` 3500c pen round (`lat.md/livestock-systems.md:83`). **committed-artifact** |
| Evidence class | **source-verified** for chore/shear guards; **committed-artifact** for pen remediation. |
