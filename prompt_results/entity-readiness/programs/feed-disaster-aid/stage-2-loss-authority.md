# Stage 2: Loss authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Filing tool anchors event, loss day, acres and documents | `logistics.ts:2159-2250` |
| Reachable | Event must be active on the loss day; documents must be known | `logistics.ts:2205-2245` |
| Executed | `evaluateDisasterAid` reads the persisted filing and overrides caller days | `disaster-aid.ts:375-383` |
| Effective | Loss day and filed day come from the filing, and caller acres are capped by filing/field | `disaster-aid.ts:375-377`; `disaster-aid.ts` tool `:140-145` |
| Observable | `UNLINKED_EVENT`/`INVALID_LOSS` refusals | `disaster-aid.ts:384-392`, `:437-449` |
| Settled | No payment on refusal | same |
| Repeatable | Filing is bounded to 24 entries | `disaster-aid.ts:90-115` |

## Trace and notes

- Positive: a claim cannot self-attest a loss; the event must cover the persisted loss day (`eventCoversLossDay`, `disaster-aid.ts:128-151`; `disasterEventActiveOnDay`, `:154-160`).
- **F-05 (Medium):** the filing's `acres` is caller-declared in `file_disaster_aid_documents` (`logistics.ts:2170`), bounded only by total farm acreage (`:2202-2205`). The claim then trusts `filing.acres` (`disaster-aid.ts:141-145`), so loss acreage is not derived from the event or from actual losses.
- The loss day must be ≤ the clock (`logistics.ts:2185-2192`; `disaster-aid.ts:381-383`).

Findings: F-05.
