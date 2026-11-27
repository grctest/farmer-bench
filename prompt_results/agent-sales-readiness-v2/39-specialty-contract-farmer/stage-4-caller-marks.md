# Stage 4 — Caller marks

Forged caller marks must not earn a premium or block a legitimate claim. Current source rejects unbound settlement, ignores caller booleans and premium marks, clamps discounts and uses the engine quote.

## What works

- Unbound settlement is refused: when a programme is claimed but there is no contract and no sampled identity, the tool returns `SPECIALTY_PROGRAMME_REQUIRED` with `enablingTool: 'sign_specialty_contract'` and `settlementCents: 0` (`src/farmbench/tools/registry/markets-specialty.ts:922-936`). `passedSpec` is derived only from persisted gates (`usesPersistedGates && gates?.allMet === true`, `:987`), so a caller `passedSpec` flag cannot grant the premium.
- Caller `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged/Required`, `offTypePct` and `isolationDistanceM` are explicitly added to `ignoredArgs` when present (`:1074-1085`); the IP premium comes from `specialtyProgrammePremiumCentsPerBu` (`:1070-1073`).
- Caller `priceCentsPerUnit` is ignored (`:1008,1058-1059`) and the price is `settledLotPriceCents(...)` from the engine market quote (`:1012-1035`). `feedPriceCentsPerBu` and `maltingPriceCentsPerBu` are echoed in `ignoredArgs` (`:1195-1207`).
- Negative discounts can no longer mint cash: `clampSpecialtyDiscountCents` clamps to `[0, 40¢ × quantity]` (`src/farmbench/engine/specialty-contracts.ts:149-161`), is applied inside `contractSettlementCents` (`:176`) and `maltingBarleySettlementCents` (`:478`), and any clamped caller value is listed in `ignoredArgs` (`markets-specialty.ts:1061-1064,1218-1222`). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- `contaminationDowngrade` now changes the price: the downgraded `grade` is passed into `settledLotPriceCents` (`:1003-1027`), closing v1's notice-only finding.

## What is broken or missing for an AI agent

- A caller can still sell a lot with an IP-looking grade/identity but no programme claim through the generic path; that sale pays only commodity price (which is correct), but no rejection explains why the premium was forfeited.
- `record_isolation`'s distance argument is self-declared (stage 3): a forged measurement is indistinguishable from a real one at settlement.
- No tool-level exploit test asserts that a forged unbound call produces zero premium change from the public dispatcher; the regression tests cover bound and state-injected cases (`tests/unit/engine/ip-identity-state-gates.test.ts`, `tests/unit/tools/wave-b-premiums.test.ts`).

## How to fix

1. Return a `NO_PREMIUM_WITHOUT_PROGRAMME` notice on commodity sales of lots with `specialtyIdentity`, naming `sign_specialty_contract`/`sample_lot`.
2. Derive isolation from state (stage 3) and add a dispatcher-level forged-mark test. [[lat.md/tool-domains#Tool domains#Result codes]]

## Evidence

`markets-specialty.ts:922-936,963-978,987,1008,1012-1035,1058-1085,1195-1222`; `specialty-contracts.ts:149-178,318-337,478`; `market-sale-paths.ts:199`; `tests/unit/engine/ip-identity-state-gates.test.ts`, `tests/unit/tools/wave-b-premiums.test.ts`. Source-verified; no runtime probe. [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
