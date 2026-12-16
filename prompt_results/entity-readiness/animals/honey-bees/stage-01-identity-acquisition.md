# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` `bees` row with 25,000c hive value; `apiary.json` `max_colonies: 30`, `hive_value_cents: 25000` | source-verified | pass |
| Reachable | `manage_bees` is registered by `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `establish` is catalog-gated by `max_colonies`/`hive_value_cents` | source-verified | pass |
| Executed | `buy_livestock` explicitly rejects `bees` with reason "use manage_bees establish for colonies" and `enablingTool: manage_bees action=establish` (`registry-livestock-sales.ts:1836`) | source-verified | pass |
| Effective | `establish` books a debit `apiary`/credit `cash` pair and allocates a deterministic colony id with a high-water mark | source-verified | pass |
| Observable | Rejection is specific and non-destructive | source-verified | pass |
| Settled | 31st colony refused by the catalog cap | source-verified (gate) | pass |

**Verdict.** Pass at source.
