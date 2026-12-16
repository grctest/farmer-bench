# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` dairy_cow: 200000c/head; parlor/tank facilities exist as rows | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.dairy_cow = 40`; housing cap agrees; `HERD_MIN_CAPACITY_CAPS` includes dairy at 6 (per buy-side doc) | source-verified (cap) / doc (min 6) | pass |
| Executed | `buyLivestock` guards before mutation; lactation-day seeding is bounded and ignored on restock | source-verified | pass |
| Effective | `sire-dairy-001` genetics entry reaches `selectionIndex` | not re-probed | unproven |
| Observable | Guide/status publish lactation, gestation, dry period, ration | source-verified (registration) | pass |
| Settled | Purchase posting only | source-verified (guard order) | pass |

**Verdict.** Pass for bounded acquisition at source; genetic merit persistence was not re-probed.
