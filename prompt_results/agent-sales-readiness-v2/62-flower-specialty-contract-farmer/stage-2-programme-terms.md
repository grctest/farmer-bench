# Stage 2 — Programme terms

**Stage verdict: works; naming risk.** **Evidence: source-verified.**

Intent: `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 11,948c seed 3 is **committed-artifact** only.
- Source symbols inspected: `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`:638`), `FLORIST_PROGRAMME_ID` (`:543`), the florist row (`:932-966`), `#specialtyProgrammeTerms` (`:970`), `#specialtyProgrammePremiumCentsPerBu` (`:983-993`), `#specialtyProgrammeUnit` (`:996-1004`), `#specialtyProgrammeDeliverySlots` (`:1007`).

The florist programme is real, not a copied constant in a prompt. The remaining issue is the legacy `premiumCentsPerBu` field name on a `bunch`-unit row (F-03).
