# Stage 2 - Release action and cost

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `release_beneficials`, M/A/E | source-verified | pass |
| Reachable | Target-guild check first | source-verified | pass |
| Executed | Charges 2,600c x acres; writes a dated 25-day release | source-verified | pass |
| Effective | `beneficial:parasitic_wasp` lot exists (`bee_supply.json`, prompt note) and is decremented when present | historical (row) / source-verified (handler) | partial |
| Observable | Returns id/lot/provenance/price basis | source-verified | pass |
| Settled | Rejected release posts nothing | source-verified | pass |

**Verdict.** Partial (Low): per-acre charge vs per-each lot price.
