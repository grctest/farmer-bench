# Gate 4 — Propagating

Verdict: **Not verifiable** (documented paths, no probe).

| Trace field | Value |
|---|---|
| Pen-to-pen / flock-wide | `advanceHerdDisease` + `withinHerdPrevalencePct` (`lat.md/livestock-systems.md:43`). **committed-artifact** |
| Predation to other herds | `guardianWalkReduction` cross-herd authority, `MAX_GUARDIAN_HERDS` (`lat.md/livestock-systems.md:153`). **committed-artifact** |
| Pasture spread | paddock parasite/forage state is per-paddock (`PaddockState`); a herd may only graze the paddock it stands in (`lat.md/livestock-systems.md:95`). **committed-artifact** |
| Copper to lamb crop / buyers | dose stamps + withdrawal gate `COPPER_TOXICITY_WITHDRAWAL_DAYS` 28 (:98). Constants **source-verified**; caller chain **not verified**. |
| Guardian dogs | `assignedGuardianReduction` documented; not re-read. |
| Evidence class | mixed as tabulated. |
