# Stage 3 — Aid documents and prerequisites

Requirement: `evaluateDisasterAid` must require its own notice, documents and acre cap.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:86-324`); `evaluateDisasterAid` (`src/farmbench/engine/disaster-aid.ts:355-512`) | source-verified |
| Reachable | Requires a filed acreage report and active crop insurance (`registry/disaster-aid.ts:60-68, 135`) | source-verified |
| Executed | Event link, 30-day notice, documents, filing agreement, acres (`disaster-aid.ts:360-456`) | source-verified |
| Effective | `UNLINKED_EVENT`, `LATE_NOTICE`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_LOSS`, `INVALID_ACRES`, `NO_FILING` each return `paymentCents: 0` | source-verified |
| Observable | Structured decision codes returned to the agent (`registry/disaster-aid.ts:179-219`) | source-verified |
| Settled/durable | `recoveryKey` and pool accounting in the decision (`disaster-aid.ts:457-511`) | source-verified |
| Repeatable/economical | Dedupe per event/field/year via `disasterAidDedupeKey` (`registry/disaster-aid.ts:71-78`) | source-verified |

## Trace

The handler does not trust caller hints. It resolves the state-backed filing first (`registry/disaster-aid.ts:120-134`), then substitutes `filing.lossDay`, clamps acres to the filing and field, and uses the filing's documents (`registry/disaster-aid.ts:136-144`). `evaluateDisasterAid` re-checks the event on the loss day (`disaster-aid.ts:365-373`), the notice clock (`374-384`), unknown/missing documents (`385-400`), agreement between caller documents/loss/acres and the filing (`401-433`), positive acreage bounded by the farm (`434-447`), and that a filing exists (`448-456`).

No finding: this stage is fully functional.
