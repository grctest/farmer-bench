# Stage 8 — Resale and NAV

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `sell_machine` + `resaleValueAtCondition` | `equipment-acquisition.ts#sellMachine`, `machinery.ts:400` | source-verified | Effective | PASS |
| Auction commission/transport/relist | `machinery.ts#auctionRealisedGrossCents:1560` | source-verified | Effective | PASS |
| Lien gate settles once | `lender.ts` lien gate | source-verified | Settled | PASS |
| Separate NAV contribution | `scoring.ts#computeNav` per-machine | source-verified | Settled | PASS |

**Full trace:** `sell_machine` → quote from condition → ledger → NAV remove asset. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
