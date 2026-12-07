# Gate 3 — Progressive and bounded

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Mechanism | Bound | Evidence |
|---|---|---|
| Vase-life decay | `remaining = max(0, remaining − days·decayPerDay)` | `flower-quality.ts:177` |
| Decay rate | `(1 + tempPenalty + humidityPenalty) × spoilage`, spoilage 1–2 | `flower-quality.ts:170-176` |
| Turgor | clamp 0–100 | `flower-quality.ts:181` |
| Damage | clamp 0–100 | `flower-quality.ts:184` |
| Grade cascade | monotone index toward `cull` | `flower-quality.ts:187` |
| Bunches per cut | `harvestedYieldPerAcre × acres` | `crop-completion.ts:1507` |
| Cuts | `cutsThisYear < expectedCutsPerYear` (4) | `flower-contract.ts:139` |

Every decay is clamped and monotonic. **Verdict: pass (source-verified).**
