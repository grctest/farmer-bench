# Stage 2 — Offer enumeration

## Question

Can the agent enumerate ancillary offers and invoke them repeatedly through the public tool surface under a fixed seed, or is the advertised path a dead end without hidden prerequisites?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:11` says `record_ancillary_income` enforces the published cap cumulatively within a phase and that a capped or loss-making job still posts the real cash movement and returns `OK`. `lat.md/tool-catalog.md#Info, compliance, and systems:37-43` lists `get_profit_levers` as the discovery surface. `lat.md/tool-domains.md#Schema fallbacks:31-35` says fallback schemas cover handler arguments so native callers can send real values rather than only `action`.

## What works

- `post_custom_offer` is live: `--seed 1` probe B0 returned `ok: true`, `code: 'OK'`, `data: { offerId: 'audit-job', rateCents: 2000, units: 5, key: 'custom_offer:audit-job:2000:5:0' }`. The offer key is stored in `programsState.applications`.
- The same offer can be invoked repeatedly in subsequent rounds and phases. Probe B1 called `record_ancillary_income({offerId:'audit-job'})` three times with no `callId`, and all three reached the handler (three distinct results, cash changed on the first).
- The provider-visible schema exposes the enumeration-critical keys: `offerId`, `rateCents`, `units`, `offFarmHours`, `licenceGranted` (probe A2), and `licenceRequired` is accepted by dispatcher validation. A posted offer supplies rate/units authoritatively; the handler ignores caller-supplied price overrides at `src/farmbench/tools/registry/finance.ts:1789-1791`, matching the anti-mint posture described in `lat.md/agent-readiness.md#Post-v2 remediation pass`.
- `get_profit_levers` advertises `record_ancillary_income` with `tool` and `requires` fields (`profit-opportunities.ts:290-294`).

## What is broken or missing for an AI agent

- **There is no enumeration tool for posted offers.** `listTools()` filtered for offer/ancillary/program names yields `post_custom_offer`, `record_ancillary_income`, `get_programs`, `get_market_offers`, but no `list_ancillary_offers`/`get_ancillary_status` (probe I3). Offers live only inside `programsState.applications` as opaque `custom_offer:<id>:<rate>:<units>:<licence>` strings; `get_programs` publishes program applications, not a decoded ancillary offer list with remaining cap.
- **The lever omits the enabling tool.** `get_profit_levers` says "a completed neighbour job" but never names `post_custom_offer`. An agent that calls `record_ancillary_income` first receives `NO_OFFER/rejected` (probe K1), which is a strike-bearing call, not a harmless hint.
- **Off-farm wage offers are not enumerable or recordable on their own.** Probe K1 sent `{offFarmHours:8, wageCentsPerHour:5000, ownerHours:8}` with no custom offer and got `NO_OFFER/rejected`, because the offer gate at `finance.ts:1728-1800` runs before `offFarmWageCents` at `:1824`. Once any custom offer exists, wage is folded into gross (probe K2: `grossCents 40100` = 100 × 1 + 8 × 5000). Thus `offFarmWageCents` is live but not an independent income source.
- **Wage inputs are invisible to native callers.** Probe K0: provider schema `wageCentsPerHour:false`, `ownerHours:false`, `additionalProperties:false`, while `validateToolArgs` accepts both (`dispatcherValidationOk: true`). This is a schema boundary defect against `lat.md/tool-domains.md#Schema fallbacks`.

## Fix

1. Add a read-only `get_ancillary_status` tool (or extend `get_programs`) that decodes `custom_offer:` entries into `{offerId, rateCents, units, licenceRequired}` and includes the current per-phase cap and headroom.
2. Set the `custom_work` lever's `requires` to `post_custom_offer` and include `post_custom_offer` in `get_profit_levers`/observation prerequisites so the first call is not a strike.
3. Add `wageCentsPerHour` and `ownerHours` to the fallback key inventory and allow a wage-only settlement path when `offFarmHours > 0` and no custom offer is supplied (see finding F2).

## Evidence citations

`src/farmbench/tools/registry/finance.ts#postCustomOffer:1664-1713`, `#recordAncillaryIncome:1717-1800`; `src/farmbench/engine/profit-opportunities.ts:290-294`; `src/farmbench/tools/input-schema-fallbacks.ts:241-380`; `src/farmbench/tools/registry.ts#fallbackInputSchema:234-249`; probes `B0`, `B1`, `I3`, `K0`, `K1`, `K2`.
