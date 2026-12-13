# Gate 10 — Repeatable and economical

A multi-season run reaches terminal state without harness faults; support-cost evidence is separate from economic viability. Evidence class: **source-verified** plus **committed-artifact**; no runtime.

| Claim | Evidence |
|---|---|
| Deterministic replay | seed/day/stream-addressed draws; canonical JSON hashing |
| Multi-season supported | `runDispatcherNoopYears`, scripted `--years`, 730-day horizon used for legacy claims |
| Terminal outcomes | `bankruptcyOutcome`/`bankruptcyReason`; `scoreFarmRun` |
| Guard paths fail safely | weather helpers throw `RangeError` on out-of-domain inputs but handlers validate days 1..365 first; `activeCompoundDisasters` rejects invalid days |
| Bounded settlement | integer cents and floats bounded per gate 3 |
| Support cost separate from viability | damage, repair and insurance postings are separate from the NAV/profit breakdown; the committed scripted reference year is unprofitable on seeds 1–3 (README, committed-artifact) |

## Economic caveat

The compound campaign is a paid retainer (`DISASTER_CAMPAIGN_ARMING_COST_CENTS`): if steps that cross the year boundary are silently dropped (F10-01), the agent paid for hazards that cannot fire. The regime-parity break (F10-03) can also make a paid frost-protection decision against the wrong temperature.

## Verdict

Gate 10 passes for terminal/repeatability; the economics of the campaign and frost gates are qualified by F10-01 and F10-03.
