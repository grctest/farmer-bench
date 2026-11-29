# Stage 12 — Resale, auction and NAV

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` from persisted condition/hours | `machinery.ts:400`; `realisticResaleValueCents:477` | source-verified | Effective | PASS |
| `auctionRealisedGrossCents` fees/floor/noise/relist | `machinery.ts:1560` | source-verified | Effective | PASS |
| Private/auction/relist share condition truth | sale handlers | source-verified | Effective | PASS |
| Ledger posts cash/inventory once | `ledger.ts#postLedgerEntry` | source-verified | Settled | PASS |
| NAV counts asset or proceeds, not both | `scoring.ts#computeNav` | source-verified | Settled | PASS |

**Full trace:** `sell_machine` → condition-derived quote → ledger → NAV. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
