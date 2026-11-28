# Engine-seeded reservation

**Verdict: guarded.** The reservation and opening quote derive from state/seed/catalog, not caller keys.

## Intent

`lat.md/enterprise-economics.md#Options and negotiation` says hidden walk-away and opening quotes are seeded from seed/session/day so probing cannot discover them.

## Reality (source-verified)

- `src/farmbench/engine/negotiation.ts:181-217` — `seededReservationPriceCents({seed, sessionId, profile, subjectKind, fairPriceCents, relationshipScore, openedDay})` = `fairPrice * (1 + effectiveSpread + noise)`, where `spread = reservation_spread_pct/100 * relationshipFactor(profile, score)` and `noise = (uniform(seed,'negotiation',openedDay, \`${sessionId}:reservation\`,0) − 0.5) * spread * 0.4`.
- `src/farmbench/engine/negotiation.ts:31` — `counterpartyKind(id)` keeps the co-op buyer distinct.
- `src/farmbench/tools/registry/advanced-systems.ts` — `open_negotiation` derives `fairPriceCents` from market/lot/catalog marks and reports caller `fairPriceCents`, `reserve`, `relationshipScore`, `bidSpreadFraction` in `ignoredArgs`.

## Observed

Source-verified this pass: no caller value other than validated inputs reaches `seededReservationPriceCents`; caller overrides are echoed into `ignoredArgs` and ignored. No new runtime probe of the numeric draw was run this pass — the prior probe value (`57188` for seed `'1'`) is retained from the earlier audit and is unchanged by the current formula.

## Classification

**Guarded.** The remaining exposure was inferential; that channel is now fixed (see `no-inference-channel.md`).
