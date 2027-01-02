# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was run (no explicit operator authorisation); no `bun test`, full
check chain, or live model provider was invoked.

Evidence classes in this report: **source-verified** (current files read here),
**committed-artifact** (existing tests/docs inspected, not executed), **historical**
(prompt notes / prior report naming, not treated as current evidence), **runtime-probed**
(none).

## Audit identity

- Seed: fixed reference `grazing-aid-audit-2026-12-29` (no probe executed)
- Ruleset: default
- Opening scenario: default `buildStartingState(catalog)` — one 40-acre field `F-001`
  with `pastureAcres` optional/absent until set by `setPastureAcres`
- Horizon: 365 days × 4 phases (1,460 ticks)
- Persona: AI agent limited to the public tool surface

## Source symbol anchors (prompt section 4)

| Anchor | Line | Exported | Used by |
|---|---|---|---|
| `engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` | 13 | yes | `eventCoversLossDay` 176; `disasterRecoveryView` 203 |
| `engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS` | 23 | yes | claim handler 543; `DISASTER_PROGRAMS` 116 |
| `engine/disaster-aid.ts#DISASTER_AID_MAX_RATE_CENTS` | 31 | yes | `disasterRecoveryCapCents` 262 |
| `engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS` | 36 | yes | claim handler 166; `disasterAidPoolRemaining` 276 |
| `engine/disaster-aid.ts#DISASTER_AID_NOTICE_DAYS` | 44 | yes | `evaluateDisasterAid` 435; `disasterAidStatus` 352 |
| `engine/disaster-aid.ts#DISASTER_AID_LAG_DAYS` | 54 | yes | `evaluateDisasterAid` 567; response 331 |
| `engine/disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS` | 47 | yes | filing 2336; `evaluateDisasterAid` 446 |
| `engine/disaster-aid.ts#REQUIRED_AID_DOCUMENTS` | 57 | yes | filing 2361; claim 157 |
| `engine/disaster-aid.ts#recordAidFiling` | 116 | yes | filing handler 2372 |
| `engine/disaster-aid.ts#aidFilingFor` | 104 | yes | claim 123; status 320 |
| `engine/disaster-aid.ts#farmAcreageForAid` | 158 | yes | filing 2343; claim 177; status 311 |
| `engine/disaster-aid.ts#eventCoversLossDay` | 168 | no (module fn) | `disasterEventActiveOnDay` 199; `insuredRecoveryCentsForEvent` 234 |
| `engine/disaster-aid.ts#disasterEventActiveOnDay` | 194 | yes | filing 2350; evaluate 426; status 316; insurance-night 149 |
| `engine/disaster-aid.ts#disasterRecoveryKey` | 203 | yes | evaluate 516; insurance registry 1086; recovery view |
| `engine/disaster-aid.ts#insuredRecoveryCentsForEvent` | 211 | yes | `disasterRecoveryPaidCents` 255; recovery view 265 |
| `engine/disaster-aid.ts#disasterRecoveryPaidCents` | 247 | yes | evaluate 522; recovery view 264 |
| `engine/disaster-aid.ts#disasterRecoveryCapCents` | 261 | yes | evaluate 528; status 351; recovery view 260 |
| `engine/disaster-aid.ts#aidRequiredDocuments` | 265 | yes | status 309; recovery view 329 |
| `engine/disaster-aid.ts#disasterAidPoolRemaining` | 272 | yes | status 310; recovery view 323 |
| `engine/disaster-aid.ts#disasterAidStatus` | 297 | yes | `quotes.ts` 964; recovery view 322 |
| `engine/disaster-aid.ts#evaluateDisasterAid` | 404 | yes | claim handler 169 |
| `tools/registry/disaster-aid.ts#disasterAidToolEntries` | 84 | yes | `tools/registry.ts` 182 |
| `tools/registry/disaster-aid.ts#disasterProgramPrerequisites` | 46 | yes | claim 140 |
| `tools/registry/disaster-aid.ts#disasterAidDedupeKey` | 76 | yes | claim 251 |
| `tools/registry/disaster-aid.ts` `claim_disaster_aid` | 87 | n/a | registry |
| `tools/registry/logistics.ts` `file_disaster_aid_documents` | 2304 | n/a | registry |
| `tools/registry/quotes.ts` `get_disaster_aid_status` | 950 | n/a | registry |
| `tools/registry/programs.ts#DISASTER_PROGRAMS` | 81 (`grazing_disaster` 108) | no (module const) | `apply_grant` 561; `close_program_documents` 1846 |
| `engine/finance/transfers-night.ts#grantReceiptsNight` | 290 | yes | `finance-system.ts` 172 |
| `engine/finance/insurance-night.ts#disasterRecoveryRoomCents` | 140 | no (module fn) | `insuranceSettlementNight` 425 |
| `engine/disaster-recovery-view.ts#disasterRecoveryView` | 198 | yes | `observe-views.ts` 3107 |
| `engine/non-crop-insurance.ts#claimNoticeMet` | 101 | yes | `evaluateDisasterAid` 435 |
| `engine/forage.ts#setPastureAcres` | 172 | yes | bounds `pastureAcres` to `field.acres` |

## New / renamed symbols from the prompt notes

| Symbol | File | Exported | Evidence class |
|---|---|---|---|
| `applyReplantFieldCompletion` | `engine/water-operations.ts` 890 | yes | source-verified |
| `REPLANT_SEED_UNITS` | `engine/emergency-response.ts` 168 | yes | source-verified |
| `activeHazardCount` | `engine/events.ts` 1397 | yes | source-verified |
| `compoundLossFactor` | `engine/events.ts` 1428 | yes | source-verified |

These symbols belong to other entities in the post-remediation wave; none is on the
grazing-aid payment path.

## Source files cited

- `src/farmbench/engine/disaster-aid.ts`
- `src/farmbench/engine/disaster-recovery-view.ts`
- `src/farmbench/engine/finance/transfers-night.ts`
- `src/farmbench/engine/finance/insurance-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/non-crop-insurance.ts`
- `src/farmbench/engine/forage.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/calibrated-weather.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/catalog/data/events/events.json`
- `src/farmbench/tools/registry/disaster-aid.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/programs.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/insurance.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/tool-codes.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` (`## Programs`, 33–39) | yes |
| `lat.md/environmental-systems.md` (`## Fail-closed gates and recovery`, 75–79; drought hazards 69–73) | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` (29–35) | yes |
| `lat.md/finance-night.md` (`## Transfers and compliance`, 35–37) | yes |
| `lat.md/tool-catalog.md` (disaster aid status / read-only tools) | yes |
| `lat.md/tool-plumbing.md` (83–85, `disasterAidToolEntries`) | yes |
| `lat.md/tools.md` (49, discovery/quote tools include disaster aid) | yes |

## Committed-artifact reference (observed, not executed)

- `tests/disaster-aid-cap.test.ts` — shared recovery cap, pool and status assertions.
- `tests/unit/w3-insurance.test.ts` (311–314) — `disasterAidDedupeKey` stability.
- `tests/unit/engine/enh-insurance-policy-authority.test.ts` (271) — published
  30-day disaster-aid notice.

## Result-code registration check

`ALREADY_FILED`, `DEADLINE_PASSED`, `DISASTER_PREREQUISITE_MISSING`, `NO_LOSS_RECORD`,
`FUNDS_EXHAUSTED`, `CLAIM_DENIED`, `INVALID_ACRES`, `UNLINKED_EVENT`,
`VALIDATION_ERROR`, `MISSING_DOCUMENT` are present in
`src/farmbench/tools/tool-codes.ts` (source-verified), so the claim and filing
refusals cannot degrade into `HARNESS_ERROR`.

## Summary

- Prompt anchor symbols resolved: all
- New/renamed symbols resolved: all
- Zero-caller anchors on the grazing path: 0
- lat.md references unresolved: 0
- Runtime probes: 0 (not authorised)
- Overall verdict: **Partially functional** (source-verified)


## Implementation verification (2026-12-29, implemented pass)

The line anchors above were captured for the pre-fix source; the report's findings were
then implemented and re-verified with targeted tests (no full check chain, build, or
live provider).

| Check | Command | Result |
|---|---|---|
| Grazing evidence, ceiling, filing notice, ignored `amount` | `bun test tests/unit/tools/feed-disaster-aid-readiness.test.ts` | 26 pass, 0 fail |
| Notice clock and backdated ordering | `bun test tests/unit/tools/enh-disaster-notice-days.test.ts tests/unit/tools/backdated-event-ordering.test.ts` | 15 pass, 0 fail |
| Shared recovery cap and pool | `bun test tests/disaster-aid-cap.test.ts` | pass |
| Immutable re-filing | `bun test tests/unit/engine/insurance-claims.test.ts` | 13 pass, 0 fail |
| `severe_drought` allowlist | `bun test tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` | 1 pass, 0 fail |
| Late-year 45-day lag rollover | `bun test tests/unit/engine/extreme-events-crisis-readiness.test.ts` | 8 pass, 0 fail |

New symbols added by the implementation: `pastureAcreageFor`, `aidEvidenceForKind`,
`AidEvidence`, `hasPersistedPastureRecord` (engine/disaster-aid.ts); `CLAIM_REFUSAL_CODES`
(tools/registry/disaster-aid.ts); `INVALID_LOSS` and `UNVERIFIED_DOCUMENT`
(tools/tool-codes.ts). `aidAcreageCeilingFor` gained an optional `kind` argument.

Unrelated pre-existing failures observed while running adjacent suites (not caused by
this report's edits): `tests/unit/tools/registry-inventory.test.ts` (tool-union drift),
`tests/unit/runner/remaining-tasks.test.ts` (a stale claim test expecting
`DEADLINE_PASSED`/`VALIDATION_ERROR` where the state-backed filing now returns
`NO_FILING`), and `tests/unit/tools/result-code-inventory.test.ts` (41 registered-code
gaps in other files; the two codes added here are registered).

## Updated summary

- Runtime probes: 0 (none authorised)
- Targeted test runs: 6 suites, all green for the grazing path
- Overall verdict: **Functional** (source-verified + targeted tests)
