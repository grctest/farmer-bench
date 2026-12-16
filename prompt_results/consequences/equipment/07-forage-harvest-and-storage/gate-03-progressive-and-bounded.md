# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | bale wet, leave in the rain, store in a field stack |
| Engine | `forage.ts#forageBaleQualityFactor`, `#forageGradeAfterRain` (harvest.ts), `#advanceForageNight`, `#WET_BALING_SEVERE_MOISTURE_PCT`, `#FORAGE_COMBUSTION_MAX_LOSS_SHARE` (0.2); `forage-constants.ts#FORAGE_STORAGE` monthly loss bands. |
| Clamps | combustion loss <= 20% of the lot in one night; storage loss banded by storage kind; quality factor 0.6-1.2 after a test. |
| Persistence | moisture/quality/rot persist with the lot. |
| Observation | combustion and moisture alerts. |
| Recovery | dry, move to barn/bag, test, feed supplement. |
| Buyer/disposal gate | blocked sale result for unsafe bales. |
| Ledger/NAV | write-down and disposal duty. |
| Exact source symbol | `forage.ts#advanceForageNight` |
| Evidence class | source-verified |

**Verdict: PASS.**
