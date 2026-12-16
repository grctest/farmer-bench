# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | housing tool group; facility rows in `animals.json` | source-verified | pass |
| Reachable | `facility_beef_confinement_barn` (CFO, 600 head) and `facility_beef_open_lot` (non-CFO, 1,000 head) | source-verified | pass |
| Executed | `checkHousingCapacity` enforces `capacityHead` | source-verified | pass |
| Effective | Facility type feeds manure/compliance handling | source-verified (rows); not re-probed (effect) | partial |
| Observable | `herdHousingSeams`; `penConditionGainFactor` publishes mud/wet/frozen gain penalty at Night | source-verified | pass |
| Settled | Housing cost/welfare reach Night | not re-probed | unproven |

**Verdict.** Partial: facility capacity is enforced at purchase; the pre-purchase facility/THI/pen-condition brief gap remains (F-F2).
