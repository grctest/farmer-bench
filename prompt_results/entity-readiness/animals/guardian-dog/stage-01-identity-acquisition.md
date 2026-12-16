# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` guardian_dog: 40000c/head | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP` (4) | source-verified | pass |
| Executed | `buyLivestock` refuses a fifth dog with the species-cap code path | source-verified | pass |
| Effective | Working-animal role is read by predation (`predation.ts` filters `guardian_dog`/`dog`) | source-verified | pass |
| Observable | Herd status publishes the dog count | source-verified (registration) | pass |
| Settled | Purchase posting only; never a revenue | source-verified (guard order) | pass |

**Verdict.** Pass.
