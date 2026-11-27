# Stage 3 — Accrual

**Verdict: Works.** Credits accrue from real acres/years with measurement uncertainty and a single rate authority.

**Design intent.** `lat.md/environmental-systems.md` expects stewardship to generate credits; `lat.md/marketing-channels.md` expects acreage-based accrual.

**Source-verified trace (S).**
- `engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:26-33`): carbon 0.35, water_quality 12, biodiversity 1, nitrogen 8 credits/acre/year.
- `#ecosystemCreditUnits` (`:111-131`): `gross = acres × years × rate`, `net = gross × (1 − uncertaintyPct/100)`, rounded to 0.001; validates positive years and uncertainty ∈ [0,100]. `#requireAcres` prevents zero/negative acreage.
- `#ecosystemCreditPaymentCents` (`:563`) is the single price authority used by verification (`:277`, `:324`), settlement tools (`tools/registry/advanced-systems.ts:1627`) and Night auto-settlement (`ecosystem-markets.ts:501`).
- `#ecosystemRegistryFeeCents` (`:103`) charges the enrollment fee separately, so gross credits are not inflated by fees.

**Runtime probe (R).** `ecosystemCreditUnits({kind:'carbon'},100,1) = 35`; rate table as above.

**What works / gaps.** Acreage and practice are state/catalog-derived; no caller-supplied `creditsIssued` is trusted. Gap: `verifyEcosystemCredits` (`:265`) uses `record.contractYears ?? program.contract_years` (3–5 years for catalog programs), so a 365-day run only realizes full accrual through the one-season enrollment option.

**Fix.** Default `verify_ecosystem_credits` to one-year accrual unless the agent explicitly chooses a multi-year contract, or surface `contractYears` in the verification result (Low: `ecosystem-markets.ts#verifyEcosystemCredits:261-265`, `tools/registry/advanced-systems.ts:1514`).
