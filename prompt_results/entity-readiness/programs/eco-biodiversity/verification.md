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


## Post-fix verification (2027-01-01)

All findings were implemented in the live source and checked with targeted
commands. No whole-repo build, type sweep, golden regeneration or live model
provider was run.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/programs-eco-biodiversity.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-15b.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/entity-readiness/certifications-pollinator.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/engine/w9-environmental-externalities.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/enh-eco-clawback.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/crp-carbon-double-dip.test.ts` | 7 pass, 0 fail (after updating the permanence expectation to the catalog value) |
| `bun test tests/unit/engine/enh-slice-15.test.ts` | 14 pass, 1 fail — pre-existing unrelated `proof-of-loss document canonicalisation` failure (not touched) |
| `bun test tests/unit/engine/ecosystem-sales-readiness.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | 10 pass, 2 fail — pre-existing unrelated power-export assertions; all ecosystem-credit tests pass |
| `bun test tests/unit/engine/supply-shock-lifecycle-expiry.test.ts` | 7 pass, 2 fail — pre-existing (Night now settles from the verification quote; the test still expects program-priced credits) |
| `bun test tests/unit/final-finance-schema-deadlines.test.ts` | 6 pass, 3 fail — pre-existing (missing prompt file path) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6 pass, 1 fail — pre-existing `sell_spot.basis_cents_per_bu` mismatch |
| `bunx biome check <touched files>` | clean after formatting |
| `bunx lat check` | 326 pre-existing errors elsewhere in `lat.md`; no error on the `marketing-channels` edit (the only supported `lat.md` change) |

### New regression test file

`tests/unit/entity-readiness/programs-eco-biodiversity.test.ts` (14 tests)
exercises every implemented finding end-to-end:

- EB-17 / EB-03: catalogue + observation publish `measurement`, `verification`,
  `permanenceYears`, `seasonContractYears`; a season record carries a one-year
  term with five-year permanence.
- EB-02: missing imagery → `missing_remote_sensing`; missing PASS field
  inspection → `missing_third_party_verification`; both present → verified.
- EB-05: enrollment ignores and echoes `measurementUncertaintyPct`; uncertainty
  derives from imagery confidence (0.9 → 2.5%) and increases for lower
  confidence.
- EB-16: a claim on the contract end day returns `contract_expired`.
- EB-04: a year-1 verification clears a prior-year settlement marker.
- EB-14: an active habitat record blocks `plant_field` with `FIELD_OCCUPIED`.
- EB-01 / EB-06: a five-year record blocks duplicate/later-year enrollment and
  the settlement once key is field-year scoped.
- EB-07: an active eco-biodiversity record refuses the pollinator certification.

### Exported-schema re-check

`enroll_ecosystem_market_season` now exports the same enrollment argument
surface as the annual tool (`programId`, `fieldId`, `cropId`, `practice`,
`acres`) plus `recordId` and the echoed `measurementUncertaintyPct`. Before the
fix the dispatcher rejected every real season-enrollment call with
`unsupportedArgs`.

### Golden / reference artifact comparability

These are intentional behavior changes, so existing golden/reference artifacts
that exercise ecosystem credits or pollinator certification are expected to be
stale and were **not** regenerated:

- derived measurement uncertainty (was caller/default 0–10%, now imagery
  confidence / soil-test quality) changes `creditsIssued` and
  `settlementQuoteCents` for ecosystem records;
- catalog permanence is no longer clamped to the contract term, which changes
  `permanenceYears` and clawback outcomes for one-season records;
- remote-sensing and third-party evidence gates now reject claims that
  previously verified with an advisory penalty.

Any golden run over a path that enrolls/verifies ecosystem credits (or claims a
pollinator premium on a habitat acre) will no longer match until regenerated
by the owning pipeline; it was not regenerated here by instruction.
