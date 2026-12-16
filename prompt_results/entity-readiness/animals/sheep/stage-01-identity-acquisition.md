# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` sheep: 25000c/head; `parseAnimalCatalog` | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.sheep = 80`; `HERD_MIN_CAPACITY_CAPS.sheep = 8`; housing cap agrees | source-verified | pass |
| Executed | `buyLivestock` rejects a sub-minimum flock before state/ledger mutation | source-verified | pass |
| Effective | Distinct species (`ewe`/`ram`/`lamb` aliases map to sheep in `SPECIES_ID_ALIASES`) | source-verified | pass |
| Observable | Guide/status | source-verified (registration) | pass |
| Settled | Purchase posting only | source-verified (guard order) | pass |

**Verdict.** Pass. The stale "1-head purchase succeeds"/"housing cap bypass" premise is refuted by the live minimum and species cap checks.
