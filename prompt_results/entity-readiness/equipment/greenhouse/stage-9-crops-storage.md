# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `greenhouse` seam · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Scout observation | `registry/greenhouse.ts:110-124` | source-verified |
| Beneficial pressure change | `:125-185` | source-verified |
| Grade effect | `agronomy.ts:1156` settlement factor | source-verified |
| Storage gate | `storage-logistics.ts#storageCapacityAvailable`, `drying.ts#binEntryAllowed` | source-verified |
| Transplants | `transplants.ts` field-stand creation | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Scout produces pest/disease observations | `registry/greenhouse.ts:110` | source-verified | Observable | PASS |
| Beneficial release changes persisted pest pressure | `:125-185` | source-verified | Effective | PASS |
| Disease reduces grade/quantity at harvest | `agronomy.ts:1156` | source-verified | Effective | PASS |
| Storage gated by capacity | `storageCapacityAvailable`, `binEntryAllowed` | source-verified | Effective | PASS |
| Transplants become real field stands | `transplants.ts` | source-verified | Settled | PASS |
| Channels pay graded truth | `postharvest.ts`, direct channels | source-verified | Effective | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
