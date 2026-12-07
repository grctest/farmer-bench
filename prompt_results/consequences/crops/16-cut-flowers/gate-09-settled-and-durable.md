# Gate 9 — Settled and durable

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Posting | Authority | Evidence |
|---|---|---|
| Seed / water / labour | Field operations and cut labour | `crop-completion.ts:1520` |
| Cooler energy | Night climate/energy postings | `greenhouse-climate.ts`, `infrastructure-assets.ts` |
| Bunch lot | `harvestToInventory` | `crop-completion.ts:1537` |
| Sale / cash | `settleFloristDemand` → `postLedgerEntry` | `flower-enterprise.ts:259` |
| NAV | `computeNav` includes lots and cooler asset | `scoring.ts#computeNav` |
| Invariants | `assertStateInvariants` | `state/invariants.ts` |

Settlement is de-duplicated by the `year:crop:day` key (`flower-enterprise.ts:285`)
and cut completion by the cycle/window re-check (`crop-completion.ts:1390`).
**Verdict: pass (source-verified; replay not re-probed).**
