# Stage 4 — Settings and calibration

**Entity:** `ROOT-STORAGE-n` · **Verdict: Mostly functional** (RC-03 carries)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_root_store` (`storage.ts:2260+`) | source-verified |
| Handler | validates temperature/RH against grain-handling root profile (`grain-handling.ts` handling_class `'root'`) | source-verified |
| Engine mutation | sets lot `storageQuality`; timers consume persisted lot days (`crop-quality.ts:213-224,353`) | source-verified |
| Observation | lot storage quality in `observe-views.ts`; `observe.ts:2377` | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 13–16 °C cure / 4–10 °C 90–95% RH hold bands validated | grain-handling root profile; `storage.ts:2260` | source-verified | Effective | PASS |
| 10–14 d / 7–14 d timers consumed from persisted days | `crop-quality.ts:213-224,353` | source-verified | Effective | PARTIAL (RC-03) |
| Agent can see/correct drifted setting | `configure_root_store` + observation | source-verified | Observable | PASS |
| Caller cannot submit unmaintained setting | handler validates profile + persisted stamp | source-verified | Reachable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled PASS · Repeatable PARTIAL.

**Findings:** RC-03 (Medium, carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
