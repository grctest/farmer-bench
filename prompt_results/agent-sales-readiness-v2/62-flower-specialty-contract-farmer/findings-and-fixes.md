# Findings and fixes — recurring florist contract farmer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**. Classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — `contractFallbackPriceCents` is read-only (Medium, advisory-only) — source-verified

Definition `engine/market-sale-paths.ts:102-104`; its only production caller is `tools/registry/quotes.ts:382`, inside a read-only quote readout. `CONTRACT_FALLBACK_FACTOR` is re-exported at `market-sale-paths.ts:99` and consumed only by that helper. A failed florist lot is actually haircut by `specialtyShortfallCents`, not this fallback.
**Fix:** call `contractFallbackPriceCents` from the specialty settlement tool when identity gates fail, or remove its citation from sale-path docs and mark it advisory explicitly.

## F-02 — `cleanoutComplete` has no production caller (Low, dead/missing) — source-verified

`engine/specialty-contracts.ts:247-251`; references exist only in `public/engine.ts:367` and `public/engine-finance.ts:233`. The live gate is `cleanoutEvidenceStatus` (`specialty-contracts.ts:232`, used at `:1156` and `tools/registry/markets-specialty.ts:370`). Two similarly named helpers can drift.
**Fix:** have `specialtyIdentityGates` call `cleanoutComplete` instead of inlining `cleanoutEvidenceStatus(...) === 'met'`; keep the status helper for readouts.

## F-03 — Misleading `premiumCentsPerBu` on the per-bunch florist row (Low, silent default risk) — source-verified

`engine/specialty-contracts.ts:948` sets `premiumCentsPerBu: 18` while `:961` sets `unit: 'bunch'`; `specialtyProgrammePremiumCentsPerBu` (`:983-993`) returns it unmodified, and `tools/registry/markets-specialty.ts:1354` divides by the oilseed lb/bu basis only for oilseed lots. A refactor treating every premium as per-bushel would scale the florist premium by ~30×.
**Fix:** add `premiumCentsPerUnit`, populate all rows, and read the legacy field only when `unit === 'bu'`.

## F-04 — No non-proxy 365-day proof; proxy lens only (High, advisory-only evidence) — committed-artifact

`proxyLens` marks a lane advisory (`runner/lifecycle-drivers-environmental.ts:1453-1456`); lens 62 is at `:1489-1496`. `docs/reference/scripted-year-baseline.json` publishes seed-3 **cash** delta **11,948c**, `pass: true` — a priced proxy, not a signed florist contract with a booked slot and a filed shortfall. No fresh seed-1 probe could run here (F-05).
**Fix:** add a non-proxy counterfactual that signs `florist_recurring`, files the four documents, books a slot, then settles with `quantity < committedQuantity`; assert cash delta, inventory debit and the 15c/bunch shortfall in the response.

## F-05 — Runtime probe unavailable (Info, environment fault) — runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run: `bun` absent; `node v26.13.1 --experimental-strip-types` aborts with `ERR_UNSUPPORTED_ESM_URL_SCHEME ... 'bun:'`. No dispatcher entry reached; no engine defect inferred.
**Fix:** rerun on a host with Bun 1.3.14 and attach the observed delta to stages 5 and 8.

## F-06 — Settlement cash writer shares a branch with legacy IP programmes (Low, drift risk) — source-verified

`tools/registry/markets-specialty.ts:1348-1410` computes `callerDiscount = 0` for the florist programme but still runs the generic IP/premium/oversupply path for all programmes; `:1299` shares `settledLotPriceCents` with other sale routes.
**Fix:** keep the shared helper but branch the payable calculation on `isFloristProgramme` at one point, with a test that a caller `variety`/`grade` cannot move cash.

## Now fixed since the original audit (verified, not findings)

- A real `florist_recurring` programme row exists (`engine/specialty-contracts.ts:932-966`) with four documents, morning/afternoon slots, `unit: 'bunch'`, `recurring: true` and `shortfallPenaltyCentsPerUnit: 15` — the old "no florist programme" gap is resolved.
- Identity/variety is rebuilt from state: `tools/registry/markets-specialty.ts#deriveIdentityRecord` (`:286-392`) and `engine/specialty-contracts.ts#specialtyIdentityGates` (`:1128-1185`), with `specialtyIdentityFailures` (`:1187`) naming enabling tools.
- Shortfall reaches cash: `specialtyShortfallCents` (`specialty-contracts.ts:1034`) called at `markets-specialty.ts:1401` and subtracted at `:1405-1410`.
- Caller price/grade/variety keys are reported ignored (`markets-specialty.ts:1332-1379`).
- `contractSettlementCents` (`:169`) and `identityPreservedSettlementCents` (`:323`) have live settlement callers (`markets-specialty.ts:1348,1380`).

## Verified working (not findings)

- `tools/registry.ts:163` registers `specialtyMarketToolEntries` (`:396`); dispatcher route is reachable.
- `engine/markets.ts#ContractDeliverySlot` (`:140`) and `#contractPricingType` (`:142-148`) drive real due-day and variant reads (`engine/marketing-contracts.ts:1028`).
- Cleanout evidence is state-derived from logged hours (`specialty-contracts.ts:1156`; `markets-specialty.ts:370`).
