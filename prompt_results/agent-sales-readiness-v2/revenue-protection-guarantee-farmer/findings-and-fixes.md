# Findings and fixes - revenue protection guarantee

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F70-1 - Standing (unharvested) acres count as zero yield in the indemnity
- `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (`:371-399`): `plantedAcres` sums harvest-log acres plus every field carrying a stand (`:384-386`), while `harvestedBu` comes only from harvest-log rows (`:378-383`); `actualBuPerAcre = harvestedBu / plantedAcres`.
- `#cropClaimReadiness` (`:1128-1154`) gates on notice, documents and a time-based `adjusterHoldUntilDay`, not on a loss finding.
- Effect: an agent can leave a field unharvested, report a loss, and be paid a shortfall indemnity computed against zero production for that field.
- Fix: compute actual yield over harvested acres only, or require a persisted per-acre loss record before including unharvested acres.

## Low

### F70-2 - APH backfill can use the latest observed yield
- `aphYieldFromHistory` (`:453-456`) fills to four years with `replacementYield ?? last observed yield`.
- Fix: publish a replacement yield per crop and disclose the basis.

## Passing checks (no finding)

- RMA profile is the authority for premium, projected/harvest price and timeliness (`insurance-engine.ts:310-348`, `:390-392`, `:1091`; `insurance.ts:295-310`).
- APH from persisted history, no caller yield (`insurance-engine.ts:425-493`).
- Claim readiness and coverage-void gates before settlement (`:1128-1210`; `insurance-night.ts:277-339`).
- Acreage-fraud guard (`insurance-night.ts` fraud branch).
- One posting per policy-year (`insurance-night.ts:340-360`).
