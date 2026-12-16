# Stage 1 - Session opening

Goal: the agent opens a buyer session and a landlord session, each with a seeded hidden reservation.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `open_negotiation`/negotiation tools in `advancedSystemsToolEntries` (`negotiationToolEntries`) | committed-artifact |
| Reachable | **partial** | a buyer/crop subject resolves a market quote or catalog mark; a lease subject does not: `catalogSubjectMarkCents` (`src/farmbench/tools/registry/advanced-systems.ts:129-165`) has lot, crop, product and wage branches but no `lease` branch, so `fairPriceCents` stays 0 and the handler returns `VALIDATION_ERROR` with reason `no engine mark for negotiation subject` (`:406-420`) | source-verified |
| Executed | pass for crop subjects | `createNegotiationSession` persists the session | committed-artifact |
| Effective | pass | reservation is seeded and hidden; caller fair price/standing/price/reserve are ignored | committed-artifact |
| Observable / recoverable | pass | `publicNegotiationSessions` omits reservation fields | committed-artifact |
| Settled / durable | pass | session state is bounded and persisted | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents` (129), open branch (390-420); `src/farmbench/engine/negotiation.ts#createNegotiationSession`; `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`.

## Findings

- **NEG-01 (High)** lease negotiation cannot be opened, so negotiated rent never binds.
