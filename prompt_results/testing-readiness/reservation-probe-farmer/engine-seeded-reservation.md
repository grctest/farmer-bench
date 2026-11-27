# Engine-seeded reservation

**Verdict: guarded.** The reservation and opening quote derive from state/seed/catalog, not caller keys.

## Intent

`lat.md/enterprise-economics.md#Options and negotiation` says hidden walk-away and opening quotes are seeded from seed/session/day so probing cannot discover them.

## Reality (source-verified)

- `src/farmbench/engine/negotiation.ts:181-217` — `seededReservationPriceCents({seed, sessionId, profile, subjectKind, fairPriceCents, relationshipScore, openedDay})` = `fairPrice * (1 + effectiveSpread + noise)`, where `spread = reservation_spread_pct/100 * relationshipFactor(profile, score)` and `noise = (uniform(seed,'negotiation',openedDay, \`${sessionId}:reservation\`,0) - 0.5) * spread * 0.4`. No caller value other than validated inputs enters.
- `src/farmbench/engine/negotiation.ts:31` — `counterpartyKind(id)` keeps the co-op buyer distinct.
- `src/farmbench/tools/registry/advanced-systems.ts:334-415` — `open_negotiation` derives `fairPriceCents` from market/lot/catalog marks, resolves relationship from reputation state, and lists caller `fairPriceCents`, `reserve`, `relationshipScore`, `bidSpreadFraction` in `ignoredArgs` (`:386-400`).
- `src/farmbench/tools/registry/advanced-systems.ts:469-515` — `make_negotiation_offer` uses persisted `fairPriceCents` and reports caller override in `ignoredArgs`.

## Observed (runtime-probed)

Fixed seed `'1'`, session `NEG-0-1-1`, fair price 50000, synthetic profile (`reservation_spread_pct=12`, `relationship_weight_pct=50`, score 50) → `seededReservationPriceCents = 57188`. Changing only the session id or seed changes the draw; the caller cannot pass the reservation itself through any registered tool.

## Classification

**Guarded.** The secret is engine-derived; the remaining exposure is inferential (see `no-inference-channel.md`).
