# Stage 6 — Rejection vs cap

## Question

Is a cap classified as a genuine rejection, and can the agent tell the two apart from the tool result codes?

## Intended contract (docs)

`lat.md/error-model.md#Tool result codes:13-19` says tool results normalize into one canonical code set and `toolStatusForCode` derives the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status. `lat.md/error-model.md#Error taxonomy:7-11` splits agent mistakes, domain rejections, provider failures, and harness faults. A cap is a legitimate paid outcome (`lat.md/enterprise-economics.md#Ancillary income:11`), so it must not be a rejection.

## Live classification chain

`src/farmbench/tools/registry/finance.ts#recordAncillaryIncome` returns `code:'OK'` for capped, fully blocked, and loss-making calls (`:1913-1929`, `:2057-2073`). The dispatcher maps result code → status at `src/farmbench/runner/dispatcher.ts#invokeToolCore:1435-1445`: `ok = status === 'ok' || 'queued' || 'partial'`; `toolStatusForCode` is `src/farmbench/tools/registry-types.ts:305-323`. Genuine domain refusals (`NO_OFFER`, `CAPACITY_EXCEEDED`, `LICENCE_REQUIRED`, `UNKNOWN_NEIGHBOUR`) are known codes and map to `rejected`.

## What works

- **Cap stays `OK`.** Probe B1 n2: `grossCents 10000`, `recordedCents 0`, `dominanceBlocked true`, `code 'OK'`, `status 'ok'`.
- **Capped-with-costs stays `OK`.** Probe I1 second call: `netCents -2000`, `dominanceBlocked true`, `code 'OK'`, `status 'ok'`.
- **Genuine refusals are distinguishable.** Probe C1: `NO_OFFER` → `status 'rejected'`; probe K1: wage-only attempt → `NO_OFFER/rejected`; probe I2: `CAPACITY_EXCEEDED/rejected` when owner hours exceed the published limit. `NO_OFFER` is a known tool code (`tool-codes.ts:246`), and the domain-rejection mapping is documented at `lat.md/agent-readiness.md#Post-v2 remediation pass` and `tool-codes.ts#DOMAIN_REJECTION_CODES:422-463`.
- The result `data` names the mechanism: `cappedCents`, `dominanceTripped`, `dominanceBlocked`, `phaseCapCents`, `recordedCents` (`finance.ts:1913-1928`, `:2057-2072`).

## What is broken or missing for an AI agent

- **A legitimate wage-only job is misclassified as `NO_OFFER`.** Probe K1: `{offFarmHours:8, wageCentsPerHour:5000, ownerHours:8}` with no custom offer returns `NO_OFFER/rejected`, because the custom-offer gate at `finance.ts:1728-1800` precedes wage computation at `:1824`. This is the suspected seam in the audit prompt, but the misclassification is at the *offer* boundary, not the cap boundary: an agent trying off-farm work without knowing about `post_custom_offer` accumulates rejections (and therefore strikes) for a legitimate action.
- **`NO_OFFER` is not in `DOMAIN_REJECTION_CODES`** (`tool-codes.ts:422-463`); it reaches `rejected` only through the generic `isKnownToolCode` fallback at `registry-types.ts:315-322`. That makes the rejection taxonomy less explicit than the docs imply and means a future code rename could silently flip it to `error`.
- **The agent has no pre-flight signal.** Because orientation shows neither the posted-offer list nor cap headroom (stage 1), the only way to learn that a call will be capped or blocked is to spend rounds calling; a genuine `NO_OFFER` from a missing offer is indistinguishable from a typo'd `offerId` until the agent reads `data.reason`.

## Fix

1. Split the gate: when `offerId` is absent and `offFarmHours > 0`, skip the custom-offer requirement and settle wage income; return `NO_OFFER` only for custom-work calls that name an unlisted offer.
2. Add `NO_OFFER`, `CAPACITY_EXCEEDED`, `LICENCE_REQUIRED`, and `UNKNOWN_NEIGHBOUR` to `DOMAIN_REJECTION_CODES` so their `rejected` status is explicit and regression-tested.
3. Expose `postedOffers` and `remainingPhaseCapCents` in `buildObservation`/`get_ancillary_status` so the agent can avoid strike-bearing probe calls.

## Evidence citations

`src/farmbench/tools/registry/finance.ts:1717-1800`, `:1913-1929`, `:2057-2073`; `src/farmbench/runner/dispatcher.ts:1435-1445`; `src/farmbench/tools/registry-types.ts#toolStatusForCode:305-323`; `src/farmbench/tools/tool-codes.ts:246`, `#DOMAIN_REJECTION_CODES:422-463`; probes `B1`, `C1`, `I1`, `I2`, `K1`.
