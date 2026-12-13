# Findings and fixes - 25 identity-preserved settlement

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## High

### H1 - Failed-lot discount is unreachable outside canola feed diversion
- Evidence: `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents` (`specialty-contracts.ts:333-347`) is called from the failed branch of `identityPreservedSettlementCents` (`:376`) and from the canola diversion (`src/farmbench/tools/registry/markets-specialty.ts:1190`). A persisted-gate failure returns `IDENTITY_GATES_FAILED` with zero settlement first (`markets-specialty.ts:1166-1236`); the only discounted outlet is `diversion === 'feed' && programmeId === 'canola_oil'` (`:1172-1221`). Ordinary spot pays commodity with no failed-lot discount (`market-sale-paths.ts:474-710`).
- Impact: the documented outcome ("failed lots are paid commodity less the published discount", e.g. `specialty-contracts.ts:691-694`, `:814-817`, `:966-968`) is not reachable for ip_corn, ip_soybean, dry bean, sunflower, potato, alfalfa etc. The agent's real choice after a gate failure is rejection or a plain spot sale.
- Fix: add a general failed-lot diversion outlet (commodity minus `FAILED_LOT_DISCOUNT_CENTS_PER_BU`, failed identity stamped on the lot), or correct the programme trap text and `lat.md/compliance-trade.md` to say the specialty outlet rejects and the lot reverts to spot.

### H2 - IP premium is per lot unit; only flower programmes are unit-checked
- Evidence: `markets-specialty.ts:1384-1389` passes the raw `quantity` as `quantityBu`; `ipPremiumCents` multiplies it by the per-bu rate (`specialty-contracts.ts:229-240`). The unit guard runs only for florist/flower programmes (`markets-specialty.ts:1098-1125`). `specialtyProgrammeUnit` defaults to `bu` (`specialty-contracts.ts:1061-1070`). Concrete case: `food_grade_dry_bean` pays `premiumCentsPerBu: 90` (`specialty-contracts.ts:804`) while dry-bean lots are `lb`-denominated (`catalog/data/crops/dry_bean.json` base price unit `lb`), so the lot is paid 90 cents per pound instead of per bushel (~1.5 c/lb at 60 lb/bu) - a 60x overpay. `ware_potato` is explicitly "per lot unit ... cents per cwt" (`:945-949`) and `premium_alfalfa` is per-tonne (`:981-984`), yet both report `settlementUnit: 'bu'`.
- Impact: premiums on lb/tonne/cwt lots are mispriced by the unit ratio; an agent can be paid far more than the published premium.
- Fix: require/convert `lot.unit` to the programme unit for every programme (as the oilseed branch already does with `oilseedLbPerBu`, `:1357-1368`), correct `specialtyProgrammeUnit` (`cwt` for ware_potato, `t` for premium_alfalfa), and echo `premiumUnit` and the effective capped rate.

## Medium

### M1 - Malting settlement reports a different figure than the cash posted
- Evidence: `postSpecialtySettlement(..., maltingSettlementCents, { settlementCents: amount, ... })` (`markets-specialty.ts:1562-1575`). `amount` is the commodity contract amount; the posted cash is `maltingSettlementCents` (`postSpecialtySettlement:1789-1812`).
- Impact: a failed-spec malting lot can report `settlementCents` above the cash received - exactly the erased-discount pattern the comment at `:1409-1412` warns about.
- Fix: report `settlementCents: maltingSettlementCents` and keep `amount` as `commodityContractCents`.

### M2 - `allMet` folds a string into a boolean AND
- Evidence: `specialtyIdentityGates` returns `allMet: Object.values(gates).every(Boolean)` (`specialty-contracts.ts:1266`) with `cleanoutEvidence` a string (`'met' | 'short' | 'no_evidence'`, `:264`). `specialtyIdentityFailures` (`:1269-1275`) can never list `cleanoutEvidence`.
- Impact: latent - the boolean `cleanout` gate currently saves the result, but the type is a lie and removing the boolean would silently open the gate.
- Fix: `allMet = approvedSku && isolation && cleanout && offType && refuge && audit`.

### M3 - Gate evidence is not observable or persisted after settlement
- Evidence: `credentials.identityPreserved` carries only `lotId/programmeId/premiumCentsPerBu/enablingTool` (`observe-views.ts:1218-1233`); settlement persists only `programmeId` and `approvedSkuId` via `withLotIdentity` (`markets-specialty.ts:1240-1249`); the non-malting response has `identityGates` but no settlement snapshot (`:1623-1647`).
- Impact: an agent must sample every lot to learn readiness and cannot audit a settled lot afterwards.
- Fix: persist a bounded gate snapshot on the lot at settlement and project it with the lot's credentials.

## Low

### L1 - Caller discount is accepted then silently dropped when gates pass
- Evidence: `appliedDiscount` feeds `amount` (`markets-specialty.ts:1345-1356`), but `ipBaseCents = ipSettlementCents` when `usesPersistedGates` (`:1413`), and `ipSettlementCents` never subtracts the discount (`specialty-contracts.ts:370-374`). It is echoed only when clamped (`markets-specialty.ts:1350-1351`).
- Fix: echo `discountCents` whenever it is not applied, or subtract it from the IP settlement.

### L2 - Sub-threshold isolation is persisted as a success
- Evidence: `record_isolation` accepts any non-negative distance and writes it (`markets-specialty.ts:718-758`), returning code `OK` with `isolationMet: false`.
- Fix: return a refusal or a warning code below `IP_ISOLATION_REQUIRED_M`.

### L3 - Refuge gate can apply when the programme never asked for it
- Evidence: `refugeRequired = has('refuge_record') || record.refugeAcres !== undefined || record.refugeTotalAcres !== undefined` (`specialty-contracts.ts:1245-1253`); seed-lot refuge stamps can therefore block a programme without a refuge document.
- Fix: enforce only when the programme lists `refuge_record`, or document the stricter rule.
