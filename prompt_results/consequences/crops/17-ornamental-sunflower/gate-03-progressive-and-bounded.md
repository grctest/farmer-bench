# Gate 3 — Progressive and bounded

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Mechanism | Bound | Evidence |
|---|---|---|
| Vase-life decay | `max(0, remaining − days·decayPerDay)` | `flower-quality.ts:177` |
| Decay rate | `(1 + temp + humidity penalties) × spoilage` (1–2) | `flower-quality.ts:170` |
| Grade cascade | monotone toward `cull` | `flower-quality.ts:187` |
| Bunches per cut | `harvestedYieldPerAcre × acres` | `crop-completion.ts:1507` |
| Cuts | `< expectedCutsPerYear` (3) | `flower-contract.ts:139` |
| Heat/hail/lodging | Stage/heat factors in yield | `yield.ts:216`, `timing-curves.ts:689` |

All decays are clamped. **Verdict: pass (source-verified).**
