# Stage 2 - Release action and cost

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `release_beneficials`, M/A/E | source-verified | pass |
| Reachable | Target-guild check first | source-verified | pass |
| Executed | Charges 2,000c x acres, writes a dated 28-day release | source-verified | pass |
| Effective | `beneficial:predatory_mite` lot exists and is decremented when present | source-verified (handler) / historical (row) | partial |
| Observable | Returns id/lot/provenance/price basis | source-verified | pass |
| Settled | Rejected release posts nothing | source-verified | pass |

**Verdict.** Partial (Low): per-acre charge vs per-each lot price.
