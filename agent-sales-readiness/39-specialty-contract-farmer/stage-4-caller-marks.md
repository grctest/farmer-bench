# Stage 4 — Caller marks

The persona expects forged caller identity marks to be rejected. Half of that expectation holds: `deriveIdentityRecord` genuinely rebuilds identity from state and ignores caller booleans, and `priceCentsPerUnit` is explicitly ignored. The other half fails — when no contract is bound, `passedSpec` is taken straight from the caller and the caller-supplied IP premium is paid; an unbounded negative `discountCents` can inflate cash without limit. The documented contamination downgrade is also cosmetic.

## What works

- `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:201-277`) reads only state: seed chain/work orders (`:159-199`), hygiene machines (`:211-231`), storage structures (`:232-240`), seed purity/traits (`:243-248`) and clock. It never reads `input['passedSpec']`, `input['cleanoutHoursLogged']` or `input['offTypePct']`; those keys are pushed into `ignoredArgs` (`:798-808`). `tests/unit/engine/ip-identity-state-gates.test.ts:205-230,329-351` asserts caller marks are ignored for sample and malting spec.
- Caller prices are rejected: `callerPrice = numberArg(input,'priceCentsPerUnit',0)` is listed in `ignoredArgs` (`:735-740,777-779`), oversized `ipPremiumCentsPerBu` is clamped to `MAX_IP_PREMIUM_CENTS_PER_BU` (`:787-797`), and `tests/unit/tools/wave-b-premiums.test.ts:317-344` plus `src/farmbench/validity/engine-exploits.ts:125-140` verify no cash mint from caller prices or a lot-less settlement. [[lat.md/validity#Publication gates]]
- Saved-trait-seed marks are backed by state: `savedTraitSeedFromState` is derived from the seed lot, and `PLANTING_BLOCKED` posts a real 50,000c licence fine when state proves the breach (`:545-581`); `postStewardshipFine` has live planting/activation callers (`registry-work-order-planting.ts:425`, `registry-work-order-activation.ts:341`).

## What is broken or missing for an AI agent

- **Forged `passedSpec` is honoured on the unbound path (F-01).** When `contractId` is omitted and the lot has no `specialtyIdentity`, `usesPersistedGates` is false (`:703-705`) and `passedSpec = input['passedSpec'] === true` (`:710-712`). With `passedSpec: true` and `ipPremiumCentsPerBu: 500`, `identityPreservedSettlementCents` pays commodity price plus a 500c/bu premium and `ipPayableCents = Math.max(amount, ipSettlementCents)` posts it to cash (`:809-820`). No document, sample or identity gate was consulted. The regression suite only covers the *bound* contract path (`ip-identity-state-gates.test.ts:232-277`), so this seam is untested.
- **Negative discount mints cash (F-02).** `amount = contractSettlementCents(quantity, price, numberArg(input,'discountCents',0))` (`:780-784`). `numberArg` accepts any finite number (`src/farmbench/tools/registry-types.ts:290-298`), and `contractSettlementCents` computes `quantity × price − discountCents` without validating the discount (`specialty-contracts.ts:35-47`). A negative `discountCents` raises `amount`, and `Math.max(amount, ipSettlementCents)` carries it into the posted payable (`:817-820`). The malting branch repeats the same caller discount at `:910-916`. No exploit probe covers it.
- **Contamination mark is inert (F-09).** `contaminationDowngrade(gradeInput, input['contaminated'] === true)` produces e.g. `grade_1_downgraded` (`:736-740`), but `settledLotPriceCents` is called with `grade: lot.grade ?? gradeInput` (`:773`), not the downgraded value. The downgraded grade appears only in response data (`:965`), so the documented downgrade never reaches cash. Here the caller mark is ignored, but so is the engine's own downgrade.
- **Premium mark is only capped, not engine-derived (F-06).** `ipPremiumCentsPerBu` is `Math.min(caller, 500)` (`:787-794`); `ignoredArgs` records it only when it exceeds the cap (`:795-797`), so a within-cap forged premium is paid and not even reported as ignored.

## How to fix

- Make `usesPersistedGates` mandatory for any settlement carrying a premium: require a signed `contractId` and a state-derived identity (or call `deriveIdentityRecord` unconditionally), and reject `passedSpec`/`ipPremiumCentsPerBu` caller keys via `ignoredArgs` on every path.
- Validate `discountCents >= 0` at the dispatch boundary and clamp inside `contractSettlementCents`; add an exploit bot asserting that a negative discount cannot raise `payableCents` above the engine quote × quantity.
- Pass the `contaminationDowngrade` result into `settledLotPriceCents` (or derive contamination from lot/harvest state) and assert a lower cash price for a downgraded lot.
- Derive the IP premium from catalogue terms and mark all caller premium marks ignored regardless of magnitude.

## Evidence

Source-verified: `markets-specialty.ts:159-277,545-581,641-820,910-916,965`; `specialty-contracts.ts:35-47,50-55,172-191`; `registry-types.ts:290-298`; `wave-b-premiums.test.ts:317-344`; `ip-identity-state-gates.test.ts:205-277`; `engine-exploits.ts:125-140`. Caller traces confirm no production caller derives an IP premium from `SPECIALTY_PROGRAMME_TERMS`. Runtime probe unavailable — see [stage-7-probe.md](stage-7-probe.md). Wiki links: [[lat.md/validity#Publication gates]], [[lat.md/compliance-trade#Specialty contracts and identity preservation]], [[lat.md/enterprise-economics#Chains and sale paths]].
