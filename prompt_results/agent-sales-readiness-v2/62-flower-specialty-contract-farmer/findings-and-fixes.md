# Findings and fixes — recurring florist contract farmer

Evidence is source-verified caller chains unless a probe result is quoted. Defect classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — `contractFallbackPriceCents` is read-only; no sale path applies the fallback (Medium, advisory-only)

- Evidence: definition `engine/market-sale-paths.ts:102-104`; its only caller is `tools/registry/quotes.ts:382`, inside a read-only quote readout. `CONTRACT_FALLBACK_FACTOR` is re-exported at `market-sale-paths.ts:99` and consumed by the quote helper only.
- Impact: an agent can observe a fallback price but a failed florist lot can settle from a different path; the prompt's "failed lot cannot escape the shortfall discount" is enforced by `specialtyShortfallCents`, not by this helper.
- Fix: call `contractFallbackPriceCents` from the specialty settlement tool when identity gates fail, or remove its citation from the sale-path docs and mark it explicitly advisory. Do not change `settledLotPriceCents` grade math to compensate.

## F-02 — `cleanoutComplete` has no production caller (Low, dead/missing)

- Evidence: `engine/specialty-contracts.ts:247-252`; references exist only in `public/engine.ts:367` and `public/engine-finance.ts:233`. The live gate uses `cleanoutEvidenceStatus` at `engine/specialty-contracts.ts:1156` and `tools/registry/markets-specialty.ts:370`.
- Impact: two similarly named helpers can drift; an agent reading the doc citation may believe the boolean helper gates settlement.
- Fix: have `specialtyIdentityGates` call `cleanoutComplete` (implemented as it is) instead of inlining `cleanoutEvidenceStatus(...) === 'met'`, and keep `cleanoutEvidenceStatus` for the status readout only.

## F-03 — `premiumCentsPerBu` field name is misleading on the per-bunch florist row (Low, silent default risk)

- Evidence: `engine/specialty-contracts.ts:948` sets `premiumCentsPerBu: 18` while `:961` sets `unit: 'bunch'`; the premium helper `:983-993` returns that value unmodified and `markets-specialty.ts:1359-1364` divides it by the oilseed lb/bu basis only for oilseed lots.
- Impact: a future refactor that treats every premium as per-bushel would scale the florist premium by 30×.
- Fix: add a `premiumCentsPerUnit` field to `SpecialtyProgrammeTerms`, populate it for all rows, and have `specialtyProgrammePremiumCentsPerBu` read the legacy field only for `unit === 'bu'`.

## F-04 — No composer-level 365-day proof; proxy lens only (High, advisory-only evidence)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times, all blocked before dispatch with injected `EIO`. Registered lens for this prompt: `proxyLens(marketLens('62-flower-specialty-contract-farmer', 'florist contract quote (priced proxy)', 580, 300))` at `runner/lifecycle-drivers-environmental.ts:1489-1496`, with `proxyLens` defined at `:1453-1456` as an advisory seam priced proxy.
- Impact: no committed artifact shows a florist contract premium or shortfall landing in cash/NAV/standing on seed 1.
- Fix: add a non-proxy counterfactual that signs `florist_recurring`, files the four documents, books a slot, then calls the settlement tool with `quantity < committedQuantity`; assert cash delta, inventory debit and the 15c/bunch shortfall in the response. A documentation-only change does not close this.

## F-05 — Runtime probe unreproducible in this environment (Info)

- Evidence: five `bun src/farmbench/cli.ts run --seed 1` attempts returned `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<run|archive-run|timeline|report>.ts"`; no dispatcher entry reached. This is an environment fault, not an engine finding.
- Fix: rerun the fixed-seed probe on a host without injected read faults and attach the observed ledger delta to stages 5 and 8.

## F-06 — Settlement cash writer shares branch with legacy IP programmes (Low, drift risk)

- Evidence: `markets-specialty.ts:1337-1410` computes `callerDiscount = 0` for the florist programme but still runs the generic IP/premium/oversupply path for all programmes; `markets-specialty.ts:1299` shares `settledLotPriceCents` with other sale routes.
- Fix: keep the shared settlement helper but branch the payable calculation on `isFloristProgramme` at a single point, with a focused test that a caller `variety`/`grade` cannot move cash.

## Verified working (not findings)

- Real `florist_recurring` terms row with documents, slots, per-bunch unit and 15c shortfall (`specialty-contracts.ts:932-966`).
- State-derived identity/variety and cleanout (`markets-specialty.ts:286-392`), enforced by `specialtyIdentityGates` (`specialty-contracts.ts:1128-1185`) with named enabling tools.
- Priced shortfall netted before cash (`specialtyShortfallCents` call at `markets-specialty.ts:1401`, subtraction at `:1405-1410`).
- Caller price/grade/variety keys reported ignored (`markets-specialty.ts:1332-1379`).
