# Stage 2 — Programme terms

Intent: `SPECIALTY_PROGRAMME_TERMS` must be the catalog terms the tool uses, with a florist programme present (`lat.md/catalog-domains#Products, markets, and finance`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `SPECIALTY_PROGRAMME_TERMS` (`engine/specialty-contracts.ts:638-967`), `FLORIST_PROGRAMME_ID` (`:543`), `specialtyProgrammeTerms` (`:970-980`), `specialtyProgrammeUnit` (`:996-1004`), `specialtyProgrammeDeliverySlots` (`:1007-1015`), `specialtyProgrammePremiumCentsPerBu` (`:983-993`).

- The terms table contains grain/IP rows plus a real recurring florist row at `:932-966`: `programmeId: 'florist_recurring'`, documents `grade_certificate`, `variety_record`, `delivery_slot`, `cool_holding_log`, `premiumCentsPerBu: 18` (field name is legacy; the row sets `unit: 'bunch'`), `unit: FLOWER_SALE_UNIT`, `deliveryDay: 160`, slots morning/afternoon, `recurring: true`, `shortfallPenaltyCentsPerUnit: 15`, crops `cut_flowers`/`sunflower_flowers`. The prompt's suspected "grain programmes but no florist programme" is **false**.
- Live callers of the table: `input-market.ts:1107`, `market-system.ts:1154`, `specialty-contracts.ts:556,597,973,987,1001,1012,1023,1045,1074,1132`, `tools/registry/markets-specialty.ts:179,814`, `tools/registry/observability.ts:1612`.
- `specialtyProgrammeTerms` has five tool-layer callers (`markets-specialty.ts:441,610,824,1047,1813`), so terms reach the agent and settlement, not just documentation.

**Verdict:** `works` — terms are real and live.

**Findings:** none functional; note the misleading `premiumCentsPerBu` field name for a per-bunch row (F-06, Low).
