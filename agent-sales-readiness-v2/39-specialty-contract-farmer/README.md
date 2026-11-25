# The specialty contract farmer — agentic readiness audit (v2)

This folder re-audits FarmBench from current source under one narrow lens: specialty programmes require filed documents and identity gates, and caller marks must be ignored. The agent files the required documents, clears identity/cleanout gates, sells into a programme and reconciles the premium to cash; it also tries missing documents and forged identity marks and expects rejection. Selling the same lot as generic grain is out of scope.

## Scope and method

- Grounded in `README.md`, `CHANGELOG.md` "Unreleased" and the non-test topic docs [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]], [[lat.md/marketing-channels#Marketing channels#Specialty contracts]], [[lat.md/catalog-domains#Catalog domains]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]], [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Validity#Calibration and performance]], [[lat.md/agent-readiness]]. Excluded test/cache/plan/deferred docs.
- Traced every section-4 symbol to definition and all callers: `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:584`), `specialtyProgrammePremiumCentsPerBu` (`:709`), `identityPreservedSettlementCents` (`:318`), `specialtyIdentityGates` (`:760`), `cleanoutComplete` (`:242`), `specialtyMarketToolEntries` (`src/farmbench/tools/registry/market-channels.ts` sibling `markets-specialty.ts:345`), `deriveIdentityRecord` (`:250`), `sample_lot` (`:559`), `record_isolation` (`:627`), `file_specialty_document` (`:494`), plus `buildObservation`/`input-schema-fallbacks.*`.
- **Runtime probe unavailable.** Three fixed-seed `bun` attempts aborted on shared-mount EIO (`error: EIO reading ".../cli/commands/<file>.ts"`) before any tool call; no result is fabricated. Findings are source-verified plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The core gap: the gates, premium and identity derivation are now genuinely live and state-derived, but a provider following the advertised schema cannot name a programme when signing (`sign_specialty_contract` has no hand-written schema and `programmeId` is absent from fallback keys), and the committed "specialty" scenario actually sells generic grain via `sell_spot`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Terms are readable via `get_specialty_terms`/`sample_lot`; enabling chain absent from observation. |
| 2. Terms | [stage-2-terms.md](stage-2-terms.md) | `SPECIALTY_PROGRAMME_TERMS` now carry numeric premiums consumed by settlement. |
| 3. Identity gates | [stage-3-identity-gates.md](stage-3-identity-gates.md) | Gates fail closed on missing evidence and a real `record_isolation` producer exists. |
| 4. Caller marks | [stage-4-caller-marks.md](stage-4-caller-marks.md) | Unbound forged `passedSpec`/premium/price marks are rejected or ignored. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Engine premium posts real cash; no standing or receivable effect. |
| 6. Tools | [stage-6-tools.md](stage-6-tools.md) | All five tools route, but the sign tool's schema cannot express `programmeId`. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Three `--seed 1` attempts EIO-blocked; no runtime rejection observed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash chain is real; committed "specialty" scenario is a generic `sell_spot`. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-08 with `Resolved since v1` and fix order. |

## Cross-cutting facts

- Identity chain: `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:250-341`) → `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:760-810`) with `specialtyIdentityFailures` (`:812-818`) → `IDENTITY_GATES_FAILED` rejection (`markets-specialty.ts:963-978`) with `enablingTool: 'sample_lot'`. Evidence producers are `sample_lot` (`:559-623`) and `record_isolation` (`:627-690`). [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
- Premium chain: `SPECIALTY_PROGRAMME_TERMS[].premiumCentsPerBu` (`specialty-contracts.ts:584-693`) → `specialtyProgrammePremiumCentsPerBu` (`:709-719`) → `ipPremiumCentsPerBu` (`markets-specialty.ts:1070-1073`) → `identityPreservedSettlementCents` (`specialty-contracts.ts:318-337`) → `postSpecialtySettlement` (`markets-specialty.ts:1367-1402`) posts `cash`/`crop_sales`.
- Discount clamping is inside the engine helper: `clampSpecialtyDiscountCents` (`specialty-contracts.ts:149-161`) is called by `contractSettlementCents` (`:176`) and both settlement branches (`markets-specialty.ts:1057-1064,1212-1222`).
- `contaminationDowngrade` (`specialty-contracts.ts:181-186`) now feeds the `grade` passed into `settledLotPriceCents` (`markets-specialty.ts:1003-1027`), so the downgrade reaches cash. [[lat.md/enterprise-economics#Chains and sale paths]]
- All specialty tools are spread into the registry at `src/farmbench/tools/registry.ts:148` from `specialtyMarketToolEntries` (`markets-specialty.ts:345`). [[lat.md/tool-domains#Tool domains#Registry groups]]
- `docs/reference/scripted-year-baseline.json:145-173` defines `specialty_ip_malting_sale` with `get_malting_n_guidance` then `sell_spot` (not `settle_specialty_contract`) and a `finalHash` identical to `pulse_grain_sale` (`:53,149`); `src/farmbench/runner/scripted.ts:1083-1102` confirms it.
