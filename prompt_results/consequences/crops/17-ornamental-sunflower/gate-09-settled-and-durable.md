# Gate 9 — Settled and durable

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Posting | Authority | Evidence |
|---|---|---|
| Hive / seed / labour | Operations and cut labour | `crop-completion.ts:1520` |
| Cooler energy | Night energy postings | `greenhouse-climate.ts`, `infrastructure-assets.ts` |
| Bunch lot | `harvestToInventory` | `crop-completion.ts:1537` |
| Sale / cash | `settleFloristDemand` → `postLedgerEntry` | `flower-enterprise.ts:259` |
| NAV | `computeNav` | `scoring.ts#computeNav` |
| Invariants | `assertStateInvariants` | `state/invariants.ts` |

De-dup by `year:crop:day` (`flower-enterprise.ts:285`) and cycle/window re-check
(`crop-completion.ts:1390`). **Verdict: pass (source-verified; replay not re-probed).**
