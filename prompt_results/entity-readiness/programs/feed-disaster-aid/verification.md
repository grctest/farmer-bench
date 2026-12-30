# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was run (no explicit operator authorisation); no `bun test`, full
check chain, or live model provider was invoked.

Evidence classes in this report: **source-verified** (current files read here),
**committed-artifact** (existing tests/docs inspected, not executed), **historical**
(prior report / issue registry), **runtime-probed** (none).

## Audit identity

- Seed: fixed reference `feed-aid-audit-2026-12-29` (no probe executed)
- Ruleset: default
- Opening scenario: default `buildStartingState(catalog)` (40-acre `F-001`)
- Horizon: 365 days × 4 phases

## Source symbol anchors (prompt section 4)

| Anchor | Line | Exported | Used by |
|---|---|---|---|
| `engine/disaster-aid.ts#evaluateDisasterAid` | 404 | yes | `tools/registry/disaster-aid.ts` 169 |
| `engine/disaster-aid.ts#recordAidFiling` | 116 | yes | `tools/registry/logistics.ts` 2372 |
| `engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS` | 23 | yes | claim handler 166; `DISASTER_PROGRAMS` |
| `engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS` | 36 | yes | claim handler 166; `disasterAidPoolRemaining` 279 |
| `engine/disaster-aid.ts#DISASTER_AID_MAX_RATE_CENTS` | 31 | yes | `disasterRecoveryCapCents` 262 |
| `engine/disaster-aid.ts#DISASTER_AID_NOTICE_DAYS` | 44 | yes | `evaluateDisasterAid` 435; `disasterAidStatus` 346; insurance-engine 136 |
| `engine/disaster-aid.ts#DISASTER_AID_LAG_DAYS` | 54 | yes | `evaluateDisasterAid` 567; response 331 |
| `engine/disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS` | 47 | yes | `file_disaster_aid_documents` 2338 |
| `engine/disaster-aid.ts#REQUIRED_AID_DOCUMENTS` | 57 | yes | filing 2361; claim 157 |
| `engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` | 13 | yes | `eventCoversLossDay` 180; recovery view 203 |
| `engine/disaster-aid.ts#aidRequiredDocuments` | 265 | yes | `disasterAidStatus` 309; claim 157 (via KIND_DOCUMENTS) |
| `engine/disaster-aid.ts#disasterAidStatus` | 297 | yes | `quotes.ts` 964 |
| `engine/disaster-aid.ts#disasterRecoveryKey` | 203 | yes | `evaluateDisasterAid` 516; `tools/registry/insurance.ts` 1086 |
| `engine/disaster-aid.ts#disasterRecoveryCapCents` | 261 | yes | `evaluateDisasterAid` 528; recovery view 249 |
| `engine/disaster-aid.ts#disasterRecoveryPaidCents` | 247 | yes | `evaluateDisasterAid` 522; insurance-night 172 |
| `engine/disaster-aid.ts#disasterAidPoolRemaining` | 272 | yes | status 310; recovery view 323 |
| `engine/disaster-aid.ts#aidFilingFor` | 104 | yes | claim 123; status 320 |
| `engine/disaster-aid.ts#farmAcreageForAid` | 158 | yes | filing 2343; claim 177; status 311 |
| `engine/disaster-aid.ts#disasterEventActiveOnDay` | 194 | yes | filing 2350; evaluate 426; status 316; insurance-night 152 |
| `tools/registry/disaster-aid.ts#disasterAidToolEntries` | 84 | yes | `tools/registry.ts` 182 |
| `tools/registry/disaster-aid.ts#disasterProgramPrerequisites` | 46 | yes | claim 140 |
| `tools/registry/disaster-aid.ts#disasterAidDedupeKey` | 76 | yes | claim 251 |
| `tools/registry/disaster-aid.ts` `claim_disaster_aid` | 88 | n/a | registry |
| `tools/registry/logistics.ts` `file_disaster_aid_documents` | 2304 | n/a | registry |
| `tools/registry/quotes.ts` `get_disaster_aid_status` | 953 | n/a | quotes registry |
| `tools/registry/programs.ts#DISASTER_PROGRAMS` | 81 (`feed_disaster` 95) | no (module const) | `apply_grant` 547 redirect; `close_program_documents` 1846 |
| `engine/finance/transfers-night.ts#grantReceiptsNight` | 290 | yes | `finance-system.ts` 172 |
| `engine/disaster-recovery-view.ts#disasterRecoveryView` | 198 | yes | `observe-views.ts` 3107 |
| `engine/non-crop-insurance.ts#claimNoticeMet` | 101 | yes | `evaluateDisasterAid` 435 |
| `engine/forage.ts#setPastureAcres` | 174 | yes | bounds `pastureAcres` to `field.acres` |
| `engine/finance/insurance-night.ts#disasterRecoveryRoomCents` | 140 | no (module fn) | `insuranceSettlementNight` 425 |

## New / renamed symbols from the prompt notes

| Symbol | File | Exported | Occurrences in `src/` | Evidence class |
|---|---|---|---|---|
| `emergencyMicroDistressReason` | `engine/credit.ts` 285 | yes | 2 (credit.ts, finance.ts) | source-verified |
| `activeHazardCount` | `engine/events.ts` 1397 | yes | 3 (events.ts, disaster-recovery-view.ts) | source-verified |
| `compoundLossFactor` | `engine/events.ts` 1428 | yes | 3 (events.ts, agronomy.ts, disaster-recovery-view.ts) | source-verified |
| `applyReplantFieldCompletion` | `engine/water-operations.ts` 890 | yes | 2 (water-operations.ts, agronomy.ts) | source-verified |

## Source files cited

- `src/farmbench/engine/disaster-aid.ts`
- `src/farmbench/engine/disaster-recovery-view.ts`
- `src/farmbench/engine/finance/transfers-night.ts`
- `src/farmbench/engine/finance/insurance-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/clock.ts`
- `src/farmbench/engine/forage.ts`
- `src/farmbench/engine/non-crop-insurance.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/insurance-engine.ts`
- `src/farmbench/engine/tax.ts`
- `src/farmbench/engine/credit.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/tools/registry/disaster-aid.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/programs.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/insurance.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` (`## Programs`, 33–39) | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` (29) | yes |
| `lat.md/compliance-trade.md#Compliance filings` (9) | yes |
| `lat.md/compliance-trade.md#Finance, certification and program authority` (129–137) | yes |
| `lat.md/finance-night.md` (`## Transfers and compliance`, 47–61) | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` (83–85) | yes |
| `lat.md/tools.md` (49) | yes |
| `lat.md/error-model.md#Tool result codes` (17–23) | yes |

## Committed-artifact reference (observed, not executed)

- `tests/disaster-aid-cap.test.ts` — shared recovery cap / pool / status
- `tests/unit/tools/enh-disaster-notice-days.test.ts` — 30-day notice and filing clock
- `tests/unit/engine/insurance-claims.test.ts` (367–400) — re-filing keeps earliest `filedDay`
- `tests/unit/runner/caveat-fixes.test.ts` — recent caveat coverage

## Result-code registration check

`ALREADY_FILED`, `DEADLINE_PASSED`, `DISASTER_PREREQUISITE_MISSING`, `NO_LOSS_RECORD`,
`FUNDS_EXHAUSTED`, `CLAIM_DENIED`, `INVALID_ACRES`, `UNLINKED_EVENT` are all present in
`src/farmbench/tools/tool-codes.ts` (source-verified), so the claim handler's refusals
cannot degrade into `HARNESS_ERROR`.

## Summary

- Prompt anchor symbols resolved: all
- New/renamed symbols resolved and called: all
- Zero-caller anchors: 0
- lat.md references unresolved: 0
- Runtime probes: 0 (not authorised)
- Overall verdict: **Partially functional** (source-verified)

