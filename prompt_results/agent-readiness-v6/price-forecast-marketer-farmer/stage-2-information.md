# Stage 2 — Information — price-forecast marketer farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_advice topic=price` | topic, crop/subject | infoAdviceToolEntries (`registry/info-advice.ts`) | source-biased noisy advice from info network; no state write | advice signal consumed at `sell_spot` | source bias and freshness in read result | source-verified |
| `buy_sensor`, `subscribe`, `get_subscriptions` | sensor/subscription ids, cash | infoEconomyToolEntries (`registry/info-economy.ts:255`) | cash debit, sensor/subscription records persisted | noise multipliers applied at Night reads | freshness and enabling tools observable | source-verified |
| `get_value_of_information` | read-only what-if | info-value.ts registration | VOI readout only | none | no settlement effect | source-verified |

## Complete trace

Information purchases debit cash and persist records; sensor and subscription noise multipliers (`engine/info-sensors.ts`, `engine/info-subscriptions.ts`) reduce read noise, and `get_advice topic=price` carries source bias/freshness. A delivered price advice can move `sell_spot` through `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68` (100 bps); that is an advice seam, not the forecast-accuracy edge. `get_value_of_information` is descriptive. Stage is source-supported; no blocker here.
