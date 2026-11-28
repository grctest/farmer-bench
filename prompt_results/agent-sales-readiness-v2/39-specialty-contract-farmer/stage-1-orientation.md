# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_specialty_terms` is registered and at seed 1 returned 13 programme ids (`ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `food_grade_oats`, `ip_sorghum`, `sunflower_oil`, `ethanol_processor`, `fresh_pumpkin`, `canola_oil`, `ware_potato`, `premium_alfalfa`, `florist_recurring`). `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:638`) is the single catalogue read by the tool (`markets-specialty.ts:814`) and by `observability.ts:1618`, so the agent sees the same terms the gate enforces. `sample_lot` and `record_isolation` return `gates`/`failed` arrays from `specialtyIdentityGates` (`markets-specialty.ts:702-719`), making gate state machine-readable before the sale.

**Broken / missing (finding F-02).** `withLotIdentity` stamps `lot.specialtyIdentity.programmeId` (`markets-specialty.ts:184-199`), but the observation slice filters lots only on `lot.programmeId` or `lot.grade === 'malting'` and passes `lot.programmeId` to the premium lookup (`src/farmbench/engine/observe-views.ts:943-958`). An identity-stamped lot therefore disappears from `get_observation` opportunities even though the settlement tool can price it.

**Fix.** Resolve `lot.specialtyIdentity?.programmeId ?? lot.programmeId` in both the filter (`:946`) and `specialtyProgrammePremiumCentsPerBu` call (`:955-957`).

Grounding: `lat.md/compliance-trade.md#Specialty contracts and identity preservation`, `lat.md/catalog-domains.md`, `lat.md/agent-readiness.md`.
