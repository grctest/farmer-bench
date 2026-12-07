# Gate 4 — Propagating

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Spread path | Mechanism | Evidence |
|---|---|---|
| Follower quality | +2% legume/cover predecessor credit | `crop-quality.ts:664` |
| Rotation pathogen pressure | `refinedRotationQualityFactor` × pathogen term | `crop-quality.ts:672` |
| Weed escape | `advanceWeedSeedbank` raises `weedSeedbank`; follower weed pressure reads it | `agronomy.ts:1425`, `crop-quality.ts:1715` |
| Soil N | `applyNutrients` on termination | `intercropping.ts:465` |
| Service credit | Ledger `other_income` | `crop-operations.ts:1479` |

**Gap (Medium):** the `terminate_intercrop` path (`intercropping.ts:432`) banks
N and residue but does not post the 5,000¢/ac service credit, which lives only in
the whole-field cover-stand completion (`crop-operations.ts:1465`). See C-01.
**Verdict: partially pass.**
