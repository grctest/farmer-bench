# Stage 11 - Byproducts and hive value

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `split`; hive sale/disposal | source-verified | pass |
| Reachable | `splitGate` prevents splitting an unready colony | source-verified | pass |
| Executed | Split creates a new colony record with its own population/health/mite state and monotonic id | source-verified | pass |
| Effective | No manure-style stream is fabricated for bees | source-verified | pass |
| Observable | Invariant validates apiary contracts; colony high-water mark | source-verified | pass |
| Settled | Hive value counted once per colony | source-verified (invariant) | partial |

**Verdict.** Partial: `assertApiaryContracts` and the high-water mark protect identity; a double-count of hive value in NAV was not re-probed.
