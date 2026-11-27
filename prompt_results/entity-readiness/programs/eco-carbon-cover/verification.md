# Verification record — `eco-carbon-cover`

## Constraints honored

- Design docs read directly (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`); no prior audit folder used for status; only batch-047 folders written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| Catalog `eco-carbon-cover` (cover_crop, 10y permanence, 350¢/acre fee, 1,800¢/credit) | present | `catalog/data/ecosystem-markets/programs.json:3–18` |
| `ecosystemPracticeEligible`, `ecosystemEnrollmentRecordForSeason` | present | `engine/ecosystem-markets.ts:89/287` |
| `verifyEcosystemCreditsFromState` | present with live caller | `ecosystem-markets.ts:336`; `tools/registry/advanced-systems.ts:1557` |
| `ecosystemCreditPaymentCents` | present with live callers | `ecosystem-markets.ts:563`; `advanced-systems.ts:1627`; `ecosystem-markets.ts:501` |
| `ecosystemPermanenceClawback` | present with live caller | `ecosystem-markets.ts:586`; `tools/registry/programs.ts:940` |
| `expireEcosystemRecordsForState` Night caller | present | `engine/compliance.ts:250` |
| Enrollment tools group | `programsToolEntries` (not `advancedSystemsToolEntries`) | `tools/registry/programs.ts:776/905` (EC-04) |
| Duplicate per-field/season guard | **absent** (EC-01) | `tools/registry/programs.ts:823–901` |
| Verification deadline in responses | **absent** (EC-03) | `programs.ts:895–901`; `advanced-systems.ts:1583–1588` |
| Payment reversal on clawback | **absent** (EC-02) | `programs.ts:960–995` |

## Evidence classes

- **source-verified**: every symbol row and code-path gap above.
- **committed-artifact**: design docs/CHANGELOG as dated intent.
- **runtime-probed**: none.
- **historical**: prior audits not used for status.

## Arithmetic sanity (source-derived, not runtime)

- 100-acre one-season enrollment: fee `100 × 350 = 35,000¢`; credits `100 × 1 year × 0.35 = 35 tCO2e`; quote `35 × 1,800 = 63,000¢`; cancellation before 10 permanence years costs `2 × 63,000 = 126,000¢` (EC-02).
- NAV bucket `ecosystemCreditsNavCents` counts only verified, unsettled records; settlement note removes them from the bucket.
- No fixed-seed 365-day run, duplicate-enrollment probe or second-season replay was executed; terminal-state economics are **not verifiable**.
