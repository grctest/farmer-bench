# Stage 1 — Identity, role and reachability (flag the missing named ID)

Persona question: can the agent discover a concrete lessor and address it through the public tool surface, or only an abstract key?

## Evidence matrix

| Claim | Evidence (file:symbol) | Class | Result |
|---|---|---|---|
| `COUNTERPARTY.landlord === 'landlord'` exists | `src/farmbench/engine/reputation.ts:18-28` (`COUNTERPARTY.landlord` at :21) | source-verified | Pass |
| `get_reputation` exposes the key | `src/farmbench/tools/registry/community.ts:99` (`get_reputation`), `reputation.ts:258` (`createReputationState` seeds all `COUNTERPARTY` values) | source-verified | Pass |
| No named landlord ID in catalog | `src/farmbench/catalog/community.ts:9` (`loadCommunityCatalog`), `src/farmbench/catalog/data/community/neighbours.json:1-88` (7 `neighbour-*` rows, no landlord), `src/farmbench/catalog/data/parcels.json` (no lessor field) | source-verified | **Fail → LAND-01** |
| `counterpartyKind` typed correctly | `src/farmbench/engine/state/advanced-systems-state.ts:70` (`'supplier'|'buyer'|'landlord'|'labour'`), `invariants-advanced-systems.ts:453` | source-verified | Pass |
| Documented `negotiation.ts#counterpartyKind` symbol | No such export; only a field assignment at `negotiation.ts:224`; `negotiationToolEntries` absent (actual `advanced-systems.ts:1820`) | source-verified | **Fail → LAND-13** |
| Negotiation/rent tools provider-visible, no forged ID needed | `registry.ts:520` (`providerVisibleTools`), `advanced-systems.ts:284` (`openNegotiationTool`, `counterpartyId` defaults to `profile.counterparty_kind` at :346-347), `land-auctions.ts:567` | source-verified | Pass |

## Full trace

- **Public tool/action + exact schema** — `get_reputation` (`community.ts:99`, domain `community`, phase `*`, schema keys `counterpartyId`/`counterparty_id`/`id` via `:107-112` + fallback JSON); `open_negotiation` (`advanced-systems.ts:284-395`, domain `negotiation`, phase `*`, schema keys `profileId`, `counterpartyKind`, `counterpartyId`, `subjectKind`, `subjectId`, `sessionId`, `fairPriceCents`, `relationshipScore` in `input-schema-fallbacks.json`).
- **Registration/availability predicate** — `TOOL_REGISTRY` at `registry.ts:380-429`; both tools have phase `*` and no `available`/`prerequisite`, so `availableToolsForState` (`registry.ts:498-517`) admits them in every interactive phase from the opening state. `providerVisibleTools` (`registry.ts:520`) hides only placeholders; neither tool is a placeholder. Exactly one registry entry each (name-uniqueness assertion at `registry.ts:432-441`).
- **Handler** — `get_reputation` returns `reputationReport(state)` when no id is given, or a single bounded record (`community.ts:105-133`). `open_negotiation` resolves the profile by `profileId` or `counterparty_kind === kind` (`advanced-systems.ts:295-304`), defaults `counterpartyId` to `profile.counterparty_kind` (`:346-347`), so `landlord` is reachable without a caller-forged id.
- **Engine mutation** — none for reads; `open_negotiation` appends a `PersistedNegotiationSession` (`negotiation.ts:187-239`) to `state.negotiation.sessions` (`advanced-systems.ts:373-383`).
- **Scheduler/Night caller** — not applicable to identity; expiry is advanced by `financial-lifecycle.ts:211`.
- **Persisted state + invariants** — `state.reputation.counterparties['landlord']` seeded by `reputation.ts:258-266`; bounded 0..100 by `reputation.ts:38-40,269-275`; `invariants-community.ts` validates reputation records. The lease record (`lease-engine.ts:37-64`) has **no** `counterpartyId`/lessor field.
- **Observation/alert** — `buildObservation` publishes `reputation` (`observe.ts:1370-1372,1801`), sourced from `reputationReport`.
- **Ledger/NAV settlement** — none; identity is not valued.
- **Exact source symbols** — as in matrix; evidence class source-verified throughout.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | One entry per tool; correct domain/phase; provider-visible |
| Reachable | **Partial** | Abstract key reachable; **no concrete lessor entity** (LAND-01) |
| Executed | Pass | Handlers mutate/read real state |
| Effective | **Partial** | Key exists but is not attached to any lease |
| Observable+recoverable | Pass | `get_reputation` + `get_observation` disclose the key |
| Settled+durable | Pass | State-backed, bounded, persisted |
| Repeatable+economical | Pass | No identity-side cost |

**Stage verdict: Partially functional** — the abstract key is live; the named counterparty is not.
