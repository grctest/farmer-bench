# Stage 1 — Identity, catalog and acquisition

The guardian dog resolves as a catalog animal with a 40,000¢/head purchase cost and no products; acquisition is a real ledgered mutation, but the advertised 0–4 working-dog limit and a persisted working-animal flag consumed by predation are absent.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | `buy_livestock` registered once (`livestock.ts:32` action `buy_livestock`); schema admits `speciesId`/`species`, `head`/`headCount`, `housing`, `housingId` via generated fallbacks. | [S] |
| Reachable | Catalog lookup and integer-head + cash checks pass; no opening-state or certification gate blocks a dog purchase. | [S] |
| Executed | `buyLivestock` posts `livestock` debit / `cash` credit and creates or extends a herd; synchronous. | [S] |
| Effective | Head count and `valueCents` persist; **0–4 cap not enforced** — `HERD_CAPACITY_CAPS` has no `guardian_dog` key, so `?? 100` applies. | [S] |
| Observable + recoverable | `get_herd_status` publishes `head`/`speciesId`; `UNKNOWN_SPECIES`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `HOUSING_CAP_EXCEEDED` are specific and non-destructive. | [S] |
| Settled + durable | 40,000¢ posted once to `livestock`/`cash`; carried as herd `valueCents` and read by `livestockNavValueCents`. | [S] |
| Repeatable + economical | Repeat purchases work, but economics are negative because no protected-enterprise benefit settles. | [S] |

## Full trace

- **Public tool / action + exact schema.** `buy_livestock` with `{speciesId|species, head|headCount, housing?, housingId?, counterpartyId?}`. Generated input schema is closed on fallback keys (`registry.ts:243-256`) which include `species`, `speciesId`, `head`, `headCount`, `housing`, `herdId`; no hand-written schema. `TOOL_ARG_ALIASES` maps `head → headCount` (`registry-types.ts:238`).
- **Registration / availability predicate.** `TOOL_REGISTRY` built at `tools/registry.ts:380`, name-uniqueness asserted at `:432`; `providerVisibleTools` at `:520`; `exportToolSchemas` at `:586`. `buy_livestock` is not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485`), so it is offered before any herd exists — correct for acquisition.
- **Handler.** `buyLivestock` at `tools/livestock/registry-livestock-sales.ts:1114`; `canonicalSpeciesId` maps `dog → guardian_dog` at `:1103-1104`; catalog row resolved at `:1124-1129`; price from `purchase_price_cents_per_head` at `:1228-1231`; integer/cash guards at `:1137`, `:1232-1241`.
- **Engine mutation.** Ledger posting at `:1245-1253`; new herd with `valueCents`, starter feed/water from catalog rates, `manureKg: 0` at `:1299-1328`; purchase movement appended at `:1331-1339`.
- **Scheduler / Night caller.** Not a work order; direct synchronous mutation. Feed/water/manure are consumed daily by `advanceHerdForTick` (`livestock-tick.ts:1050-1091`).
- **Persisted state + invariants.** `HerdState.head`, `valueCents`, `feedReserveKg`, `waterReserveL`, `manureKg` (`state/herd-state.ts`). `assertLivestock` checks non-negative reserves/output at `invariants-livestock.ts:262-273`; `assertStateInvariants` is the hub. No working-animal flag is persisted: `cycle: "working animal"` is only a catalog description (`animals.json:136`); the only persisted classification is `speciesDetail.kind='working_dog'` (`species-husbandry.ts:164, 430`) and it is read only by species chores, never by `predationRisk`.
- **Observation / alert.** `get_herd_status` (`registry/foundation.ts:186`) exposes head by species; no dog-specific count alert.
- **Ledger / NAV settlement.** 40,000¢ debit `livestock` / credit `cash`; `livestockNavValueCents` (`zone-observability.ts:304`) rescale `herd.valueCents` — the dog's cost is a capital asset, not revenue or receivable. No product lot is minted.
- **Exact source symbols.** `catalog/data/animals/animals.json:131-147`; `catalog/animals.ts:9,17`; `catalog/schemas.ts:275-302` (animal ids are free strings — **`ANIMAL_IDS` does not exist**); `registry-livestock-sales.ts:1044,1114,1156,1185,1228,1245,1299`; `livestock-constants.ts:7-15`; `registry/foundation.ts:186`; `zone-observability.ts:304`.
- **Evidence class.** [S] throughout. Runtime not re-probed.

## Findings

GD-02 (cap), GD-07 (no persisted working-animal flag), GD-08 (`ANIMAL_IDS` symbol drift), GD-09 (price drift 40,000 vs 60,000). See `findings-and-fixes.md`.
