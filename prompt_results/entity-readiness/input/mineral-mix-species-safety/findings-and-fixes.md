# Findings and fixes - mineral-mix / sheep-mineral

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| MIN-01 | Medium | The same-day copper dose can be applied again. | Stamp a per-herd per-day dose key in `assessCopperPoisoning`. | Positive: a second same-day dose is refused. Negative: the next day's dose runs. |
| MIN-02 | Medium | Copper deaths reduce herd value without a livestock write-off entry. | Post `livestockWriteOffEntries` for copper deaths. | Positive: herd value and ledger reconcile. Negative: a healthy herd is unchanged. |
| MIN-03 | Low | Copper composition/species scope are engine-only. | Move them into the feed catalog. | Positive: one authority. Negative: no behavior change. |

## Not re-reported (resolved in current source)
The default species gate refuses cattle mineral on sheep; dose-based toxicity, 28-day withdrawal and sale block are live; `sheep-mineral` is a clean recovery SKU; catalog ids/prices are distinct and the lot is consumed at most once.
