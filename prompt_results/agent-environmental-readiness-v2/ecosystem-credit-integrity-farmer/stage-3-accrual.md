# Stage 3 — Accrual

**Verdict: works.** Credits accrue from real acres/years with measurement uncertainty and a single rate authority. **[source-verified]**

**Design intent.** `lat.md/environmental-systems.md` expects stewardship to generate credits; `lat.md/marketing-channels.md#Ecosystem markets` expects acreage-based accrual.

**Current source trace.**
- `ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR:26-33`: carbon 0.35, water_quality 12, biodiversity 1, nitrogen 8 credits/acre/year.
- `#ecosystemCreditUnits` (111-131): `gross = acres × years × rate`, `net = gross × (1 − uncertaintyPct/100)`, rounded to 0.001; validates positive years and uncertainty.
- `#ecosystemCreditPaymentCents` (563) is the single price authority used by verification (277, 324), settlement tools (`advanced-systems.ts:1627`) and Night auto-settlement. `#ecosystemRegistryFeeCents` charges enrollment separately. **[source-verified]**

**Runtime probe.** `ecosystemCreditUnits({kind:'carbon'},100,1)=35`; rate table as above. **[runtime-probed]**

**What works / gaps.** Acreage and practice are state/catalog-derived; no caller-supplied `creditsIssued` is trusted. Nuance: the generic `#verifyEcosystemCredits:261-265` uses `record.contractYears ?? program.contract_years` (3–5 years), so a single-season realization relies on the one-season enrollment option or the state-backed path. **[source-verified]**

**Fix (Low).** Default the verify tool to one-year accrual, or surface `contractYears` in the verification result (`tools/registry/advanced-systems.ts:1514`).
