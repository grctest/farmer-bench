# Verification — `eco-biodiversity` program

Static re-verification on 2026-12-29 against the current `src/`, `lat.md/`,
`README.md` and `CHANGELOG.md` tree. No runtime dispatcher probe was run; no
`bun test`, full check chain or live model provider was used.

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `eco-biodiversity-audit-20261229` |
| Ruleset | `realism_v1` (`resolveRunConfig` always returns it) |
| Difficulty / observability | `standard` / `full` |
| Opening scenario | canonical standard opening from `buildStartingState` (F-001, 40 ac leased, no standing crop, 10,000,000¢ cash) |
| Horizon | 365 days (year 0 → year 1) |
| Target program | `eco-biodiversity` |

## Evidence classes

- `source-verified` — read directly from the current source tree in this pass.
- `committed-artifact` — existing test files read (not executed), listed below.
- `historical` — prior finding-lineage statements, reused only after re-derivation.
- `runtime-probed` — **none** in this pass.

## Source symbol anchors

Counts are occurrences of the identifier across `src/` excluding `src/_astro/**`,
`src/_elysia/**` and JSON files. All anchors below resolve in the current tree.

| Anchor | File present | Symbol present | Exported | Occurrences |
|---|---|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentGuards` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` | yes | yes | yes | 6 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceKind` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemRegistryFeeCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentDuplicate` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` | yes | yes | yes | 11 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey` | yes | yes | yes | 8 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementMarker` | yes | yes | yes | 6 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` | yes | yes | yes | 16 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPendingClawbackCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemYearsHeld` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemShortTermProgram` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentTermYears` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#allocateEcosystemRecordId` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementNoticeId` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` | yes | yes | yes | 4 |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | yes | 2 |
| `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` | yes | yes | yes | 3 |
| `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/operations-log.ts#fileOperationsLog` | yes | yes | yes | 3 |
| `src/farmbench/engine/programs.ts#programStackingAllowed` | yes | yes | yes | 12 |
| `src/farmbench/engine/programs.ts#crpConservationConflict` | yes | yes | yes | 13 |

## Source files and symbols cited

- `src/farmbench/catalog/data/ecosystem-markets/programs.json`
- `src/farmbench/catalog/ecosystem-markets.ts` (`ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`, `loadEcosystemMarketCatalog`)
- `src/farmbench/catalog/schemas.ts#EcosystemProgramSchema`
- `src/farmbench/catalog/loader.ts` (`loadEcosystemMarketCatalog`, `assertEcosystemMarketReferences`)
- `src/farmbench/catalog/source-register.ts`
- `src/farmbench/engine/ecosystem-markets.ts`
- `src/farmbench/engine/verification.ts`
- `src/farmbench/engine/operations-log.ts`
- `src/farmbench/engine/programs.ts`
- `src/farmbench/engine/certifications.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-views-slices.ts`, `observe-alerts.ts`
- `src/farmbench/engine/finance/lending-night.ts`, `lifecycle-night.ts`, `finance-system.ts`, `financial-lifecycle.ts`, `compliance.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`, `state/invariants-advanced-systems.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`, `tools/registry/programs.ts`, `tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`

## lat.md references checked

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/marketing-channels.md#Ecosystem markets` | yes |
| `lat.md/crops.md#Intercropping and polyculture` | yes |
| `lat.md/compliance-trade.md#Compliance filings` | yes |
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/tool-catalog.md#Water and advanced systems` | yes |

## Exported-schema check (non-mutating introspection)

A one-shot `exportToolSchemas()` + `findTool()` read (not a dispatcher call)
confirmed the six provider-visible tools:

| Tool | Domain | Phase | Read-only | Key surface read |
|---|---|---|---|---|
| `get_ecosystem_markets` | `ecosystem_markets` | `*` | yes | (no filter args) |
| `enroll_ecosystem_market` | `ecosystem_markets` | `*` | no | `programId`, `fieldId`, `cropId`, `practice`, `acres`, `measurementUncertaintyPct`, `recordId` |
| `enroll_ecosystem_market_season` | `programs` | `M/A/E` | no | same keys plus `recordId` |
| `verify_ecosystem_credits` | `ecosystem_markets` | `*` | no | required `recordId`; `fieldId`/`field_id`, `loggedActions`, `practice` |
| `settle_ecosystem_credits` | `ecosystem_markets` | `*` | no | `recordId`/`record_id` |
| `cancel_ecosystem_enrollment` | `programs` | `M/A/E` | no | `recordId`/`record_id`, `reversalPct`/`reversal_pct` |

All six are registered exactly once, provider-visible (no placeholder) and have
no `available`/`prerequisite` predicate.

## Committed artifacts read (not executed)

- `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` — covers enrollment
  fee, verification rejection and settlement; types file recordable `plant`
  evidence without a work order (fails against the current `NO_WORK_EVIDENCE`
  contract; supports EB-13).
- `tests/unit/engine/ecosystem-settlement-once.test.ts` — covers at-most-once
  settlement across tool + both Night passes.
- `tests/unit/engine/enh-eco-clawback.test.ts` — covers clawback preview.
- `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` — covers season
  enrollment reachability and expiry auto-settlement.
- `tests/unit/fail-closed-evidence.test.ts` — asserts a hard failure with no
  filed practice evidence.
- `tests/unit/engine/enh-slice-15b.test.ts` — season enrollment evidence shape.
- `tests/unit/tools/registry-inventory.test.ts`, `tests/unit/tool-schema-parity.test.ts`
  — tool names and schema parity.

## Path trace performed

1. `TOOL_REGISTRY` (`tools/registry.ts:882`) → provider-visible entries →
   `exportToolSchemas` (line 1208).
2. `availableToolsForState` (line 1092) / `isToolAvailableInPhase`
   (`registry-types.ts:152`) — confirmed no additional gate on the six tools.
3. Dispatcher `validateToolArgs` / `normalizeToolArgKeys`
   (`runner/tool-validation.ts:252`, `registry-types.ts:354`) → `invokeTool`.
4. Handlers: `advanced-systems.ts` (get 323, annual enroll 2089, verify 2299,
   settle 2398), `programs.ts` (season enroll 1518, cancel 1701).
5. Engine: `ecosystem-markets.ts` (catalog eligibility 143, enrollment 188,
   evidence 280/325, stacking 398/412/433, verify 591/638/651/758, settlement
   516/532/550/573, expiry 930/973, price 1070, NAV 882/1085, clawback 1094/1138).
6. Night callers: `lending-night.ts:153` → `compliance.ts:341`
   (`sweepComplianceFilings`) → `expireEcosystemRecordsForState`;
   `lifecycle-night.ts:30` → `financial-lifecycle.ts:63`; composed in
   `finance-system.ts:158` and `:181`.
7. Observation / alert: `observe-views.ts:122` and `:2674`;
   `observe-alerts.ts:1256`; `observe-views-slices.ts:116` (900-char budget).
8. Ledger / NAV / invariants: `postLedgerEntry`, `accountBalanceCents`,
   `scoring.ts` `defaultEcosystemCreditsCents` and bucket haircut,
   `state/invariants-advanced-systems.ts#assertEcosystemRecord`.

## Summary

- Source anchors cited: 40; missing: 0; unexported: 0; zero-caller: 0.
- `lat.md` references unresolved: 0.
- Findings re-derived: **17** (Critical 1, High 5, Medium 8, Low 3).
- Runtime probes: **0** (no operator authorization). Every claim about
  behaviour is source-derived, not a runtime success claim.

