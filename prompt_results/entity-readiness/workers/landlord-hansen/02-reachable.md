# Stage 2 — Discovery and interaction (Reachable gate)

Scope: can an agent discover `landlord-hansen` through an observation/status tool and
initiate the documented interaction (a lease with the lessor, a rent renegotiation, a
lease notice) through a public tool, without hidden state or caller-forged values?

## Verdict

**Partially functional (source-verified).** Discovery and the request tools are reachable,
but the only tool that answers a rent renegotiation (`decide_rent_renegotiation`) cannot be
dispatched: its arguments are not in the closed dispatch schema. The advertised enabling
tool therefore dead-ends at the 14-day expiry sweep.

## Public tool / action surface

| Tool | Domain / phase / order | Admitted? | Evidence |
|---|---|---|---|
| `get_reputation` | community / `*` / 83 | yes (agentSafe, not placeholder) | `registry/community.ts:427-500`; `TOOL_REGISTRY` admission `registry.ts:1005-1010` |
| `get_lease_status` | leases / `*` / 29.6 | yes | `registry/leases.ts:2227-2293` |
| `create_lease` | leases / `M/A/E` / 28 | yes | `registry/leases.ts:541-691` |
| `settle_negotiated_lease` | leases / `M/A/E` / 28.5 | yes | `registry/leases.ts:693-841` |
| `give_lease_notice` | leases / `M/A/E` / 29.7 | yes | `registry/leases.ts:2294-2359` |
| `terminate_lease` | leases / `M/A/E` / 29.8 | yes | `registry/leases.ts:2361-2454` |
| `request_rent_renegotiation` | leases / `M/A/E` / 108 | yes | `registry/land-auctions.ts:820-923` |
| `decide_rent_renegotiation` | leases / `M/A/E` / 108.5 | **no** — validation rejects `decision` | `registry/land-auctions.ts:926-1009`; `tool-validation.ts:290-335` |
| `negotiate_lease` | community / `M/A/E` / 89 | yes | `registry/community.ts:1730-1812` |
| `open_negotiation` | negotiation / `*` / 119 | yes | `registry/advanced-systems.ts:368-...` |

Availability predicate: none of the lease/community tools declare `available`/`prerequisite`
gates in `availableToolsForState` (`registry.ts:1092-1157`); they are admitted by phase and
`isAgentAdmitted` only (`source-verified`).

## Registration → dispatch trace

1. `TOOL_REGISTRY` (`registry.ts:883-936`) builds each generated schema. `decide_rent_renegotiation`
   has no hand-written `inputSchema` and no `REQUIRED_TOOL_ARGS` entry, so its
   `validationInputSchema` is `validationSchemaFor('leases', true)` — a **closed**
   `additionalProperties: false` schema over `VALIDATION_ARG_KEYS` (`registry.ts:261-280, 675-700`).
2. `VALIDATION_ARG_KEYS` is the union of `ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME`,
   `REQUIRED_TOOL_ARGS`, `CONDITIONAL_REQUIRED_TOOL_ARGS` and a short literal list
   (`registry.ts:676-699`). `decision` and `answer` appear in none of them; `requestId` is
   admitted only because the consultation required-argument group names it
   (`registry.ts:650-656`). `src/farmbench/tools/input-schema-fallbacks.json` `all` contains
   neither `decision` nor `requestId` (checked directly).
3. `validateToolArgs` compiles `tool.validationInputSchema ?? tool.inputSchema`
   (`src/farmbench/runner/tool-validation.ts:290-306`) and rejects unknown properties. A
   dispatcher call carrying `{ requestId, decision: 'accept' }` therefore fails with a
   schema `additionalProperties` error, and without `decision` the handler returns
   `VALIDATION_ERROR` (`registry/land-auctions.ts:955-961`).
4. `invokeTool` → `availableToolsForState` → `validateToolArgs` → `tool.invoke` (`dispatcher.ts`
   `invokeToolCore`) is the only path; the handler is never reached for a schema-valid call.

## Engine side (the interaction exists and mutates)

- `request_rent_renegotiation` creates a pending `RentRenegotiationState` (status `pending`,
  `decisionDueDay = day + 14`) on `state.landAuctions.renegotiations`
  (`registry/land-auctions.ts:861-921`), priced by `renegotiateLeaseRent`
  (`lease-engine.ts:1031-1109`) from `commodityCycleIndex(pos)` and the resolved landlord score.
- `negotiate_lease` (`registry/community.ts:1757-1811`) creates a pending request with a
  standing-derived discount (`score >= 65` → up to 5%).
- `decideRentRenegotiationForState` (`lease-engine.ts:1934-2047`) applies the decision,
  adjusts standing (`accept` +1, `refuse` −2) and rewrites the agreement/parcel rent.
- `expireRentRenegotiationsForState` (`lease-engine.ts:1893-1933`) is called by `leaseRentNight`
  (`finance/obligations-night.ts:393-410`) and closes pending requests past their deadline.
- Nothing else calls `decideRentRenegotiationForState`.

## Discovery trace

- `get_reputation` (phase `*`) returns `{ counterparties: reputationReport(state) }`, which
  includes `landlord-hansen` with `score`/`band` (`reputation.ts:461-486`).
- `get_lease_status` returns the agreement spread, including `landlordId: 'landlord-hansen'`,
  installments, notice/renewal days and pending lease settlements (`registry/leases.ts:2229-2286`).
- `buildObservation`'s `reputation[]` row exposes the same standing (`observe-views.ts:8097`).

## Ledger / settlement

No ledger posting on discovery. `request_rent_renegotiation` posts nothing until a decided
accept ("No rent or standing moves yet", `land-auctions.ts:883-885`).

## Findings

- **LHS-C1 (Critical)** — `decide_rent_renegotiation` is not dispatchable. See
  [findings-and-fixes.md](findings-and-fixes.md).
- **LHS-M3 (Medium)** — no landlord-specific next enabling tool on lease discovery.

