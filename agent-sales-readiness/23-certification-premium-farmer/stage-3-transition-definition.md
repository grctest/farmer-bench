# Stage 3 — Transition definition

The agent needs the transition definition applied at settlement to be the same one it enrolled under. The catalog supplies a one-season `organic_transitional` definition with a zero-year transition, and all three sale paths read definitions directly from the catalog, so the transitional status is genuinely honored. The hardcoded `ORGANIC_TRANSITIONAL_DEFINITION` constant is only a fallback for a context without a catalog and has no live effect in dispatcher runs.

## What works

- `ORGANIC_TRANSITIONAL_DEFINITION` (`src/farmbench/engine/certifications.ts:22-34`) declares `transition_years:0`, `premium_pct:9`, `audit_probability_pct:35`, `annual_record_requirement:2`, `crop_ids:['*']`. The catalog copy at `src/farmbench/catalog/data/certifications/certifications.json:17-29` is byte-for-byte equivalent in the modeled fields.
- `certificationStatus` (`src/farmbench/engine/certifications.ts:62-88`) computes `transitionEnd = startedAt + transition_years × 365` and returns `certified` when `clock ≥ transitionEnd`; with 0 years the enrolled application is `certified` immediately (`:348-351`). `certificationDaysRemaining` returns 0 (`:90-103`). [[lat.md/compliance-trade#Certifications]]
- All sale paths pass catalog definitions into the resolver: `src/farmbench/tools/registry/markets.ts:315-324`, `src/farmbench/tools/registry/market-channels.ts:271-272,509-516`, and `src/farmbench/tools/livestock/registry-livestock-sales.ts:350-357`. Hence `activeCertifications` (`:136-159`) finds `organic_transitional` and `certificationCoversCrop('*')` (`:126-133`) admits every crop.
- `certificationsWithTransitional` (`src/farmbench/engine/certifications.ts:105-115`) appends the fallback only when the id is absent; since the catalog already ships it, the append is a no-op in a normal run. It is called from `definitionsFrom` (`src/farmbench/tools/registry/certification.ts:27-33`) only — not from any sale path.

## What is broken or missing for an AI agent

- **The hardcoded `ORGANIC_TRANSITIONAL_DEFINITION` is effectively dead in production.** Its only production reference is inside `certificationsWithTransitional`, which is a no-op against the shipped catalog; no other `src/` file imports the constant. Two copies of the definition can drift silently (audit probability, premium, fee, record requirement) with nothing keeping them equal.
- **The 3-year `organic` program is a trap for a one-season agent.** It is fully enrollable and charges 3,000 cents/acre (`certifications.json:5-15`), but `certificationUnreachableThisRun` (`certifications.ts:117-123`) returns true and no sale can pay its premium inside 365 days. `agent-readiness.md` still describes this as "organic cannot reach certified status within one 365-day run" without noting the reachable transitional profile ([[lat.md/agent-readiness#Certified and ecosystem-services farmer]]).
- `certificationExpectedRecords` (`src/farmbench/engine/certifications.ts:183-199`) derives expected records from completed certified years; a day-1 0-year certification expects `1 × 2 = 2` records, so the agent must file twice or the sale audit can zero the premium. This requirement is only visible through `get_certifications`, not the observation loop.

## How to fix

- Derive `ORGANIC_TRANSITIONAL_DEFINITION` from the catalog (or delete it and make `certificationsWithTransitional` read the catalog entry), so there is one authoritative definition for both application and settlement.
- Make `apply_certification` reject or explicitly warn when `certificationUnreachableThisRun` is true, and update [[lat.md/agent-readiness#Certified and ecosystem-services farmer]] to state that `organic_transitional` is reachable at 0 years.
- Include `expectedRecords` and `recordsComplete` for each active certificate in the proposed observation slice so the agent can plan the two required filings before the sale.

## Evidence

Source-verified: `src/farmbench/engine/certifications.ts:22-34,62-123,136-159,327-363`; `src/farmbench/catalog/data/certifications/certifications.json:5-29`; `src/farmbench/tools/registry/certification.ts:27-33`; `src/farmbench/tools/registry/markets.ts:315-324`; `src/farmbench/tools/registry/market-channels.ts:271-272,509-516`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:350-357`. Fixed-seed probe unavailable (canonical JSON `TypeError`, see folder README).
