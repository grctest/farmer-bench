# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` swine: 30000c/head; `parseAnimalCatalog` | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.swine = 100`; `MAX_SOW_HEAD = 8` checked by `assertLivestock` from state | source-verified | pass |
| Executed | `buyLivestock` cap/housing/cash guards before mutation | source-verified | pass |
| Effective | Facility variants `facility_swine_finisher_small`, `..._commercial`, `facility_swine_nursery_standard` exist as catalog rows | source-verified (rows) | pass |
| Alias | `swine_finish` is a calibrated alias (`SPECIES_ID_ALIASES`), not a distinct species; no separate nursery/sow species exists | source-verified | partial |
| Settled | Purchase posting only | source-verified (guard order) | pass |

**Verdict.** Partial: the SW-02 alias-collapse caveat (nursery/sow distinctions collapse into `swine`) remains open at source.
