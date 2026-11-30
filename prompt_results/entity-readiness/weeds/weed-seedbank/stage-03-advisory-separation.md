# Stage 3 — Advisory separation

**Verdict: partially functional — boundary correct, premise stale (WD-03)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `soil.ts#projectWeedSeedbank:1159`; `observability.ts#weedRiskView:427` |
| Reachable | PASS | published on `get_field_status` |
| Executed | PASS | three-season no-control projection |
| Effective | PARTIAL | advisory only; writes no seedbank and posts no settlement — correct boundary |
| Observable/recoverable | PASS | read tool explicitly `advisory:true` (`:446`) |
| Settled/durable | PASS | no settlement effect (by design) |
| Repeatable | PASS | pure |

The prompt's 'no production caller' claim is stale: the helper has a live advisory reader. **Trace:** `get_field_status` → `weedRiskView` → `projectWeedSeedbank` → projection only. **Evidence class:** `source-verified`; premise `historical`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
