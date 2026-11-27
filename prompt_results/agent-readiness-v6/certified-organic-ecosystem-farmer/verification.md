# Verification — certified-organic + ecosystem-services farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench` copied during this audit.
- **committed-artifact** — non-test `lat.md/` docs and root README/CHANGELOG; design intent only.
- **historical** — prior audit folders, used only as leads and explicitly re-checked.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no test/check chain, CLI, dispatcher or live model.

## Symbol existence check (section 4)

All cited symbols exist: `createCertificationApplication` (`engine/certifications.ts:697`), `certificationDaysRemaining` (`:133`), `certificationUnreachableThisRun` (`:176`), `certificationRecordsComplete` (`:443`), `auditCertificationsNight` (`:592`), `resolveCertificationSale` (`:884`), `withAutoRecordedWorkOrders` (`engine/operations-log.ts:136`), `recordsDue` (`:245`), `operationsLogCoverage` (`:250`), `loggedActionsFor` (`:160`), `schedulerToolEntries` (`tools/registry/scheduler.ts:172`), `evaluateVerificationCheck` (`engine/verification.ts:251`), `executeCommand` (`engine/commands.ts:69`), `verifyEcosystemCreditsFromState` (`engine/ecosystem-markets.ts:336`), `ecosystemCreditPaymentCents` (`:563`), `ecosystemPendingClawbackCents` (`:638`), `expireEcosystemRecordsForState` (`:477`), `ecosystemNavCents` (`:574`), `advancedSystemsToolEntries` (`tools/registry/advanced-systems.ts:1918`), `programsToolEntries` (`tools/registry/programs.ts:248`), `postFsaArcPlc` (`engine/programs.ts:1219`), `fsaEligibility` (`:168`), `programStackingConflict` (`:74`), `allocateExtendedPrograms` (`:463`), `crpEnrollmentEffects` (`:513`), `settlementSweepsNight` (`engine/finance/lending-night.ts:105`), `crpRentalNight` (`engine/finance-system.ts`), `sellSpotToolEntries` (`tools/registry/markets-tool-sell-spot.ts:99`), `marketChannelsToolEntries` (`tools/registry.ts`), `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), `sweepComplianceFilings` (`engine/compliance.ts:245`), `auditComplianceFilings` (`engine/compliance.ts:407`), `assertOperationsLogState` (`engine/state/invariants-extra.ts:1750`), `assertAdvancedSystemsState` (`engine/state/invariants-advanced-systems.ts:212`), `buildObservation` (`engine/observe.ts:2280`), `classifyToolError`/`canonicalToolCode` (`tools/tool-codes.ts:941/897`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`). No cited symbol was stale or absent.

## Re-check of prior (historical) findings

- Prior F09-01 (`auditCertificationsNight` unwired) is **fixed**: `engine/finance/lending-night.ts:132` now calls it.
- Prior F09-02 (`withAutoRecordedWorkOrders` only in verification tool) is **fixed**: `recordCompletedWorkOrder` is called by `engine/scheduler/index.ts:2077`; auto-log also runs in `tools/registry/scheduler.ts:1016`.
- Prior F09-04 (`executeCommand` unwired) is **still open** and recorded as current F09-02.
- Prior F09-03 (organic horizon) is **still open** and recorded as current F09-01.

## Source-derived facts

- Catalog certifications: organic 3 years / 18%, organic_transitional 0 years / 9%, local_csa 0 years / 12% (channel-gated), welfare_certified/grass_fed 1 year.
- `certificationUnreachableThisRun` arithmetic (1095 > 365 - day) makes the 18% tier unreachable in a 365-day run; the 9% and 12% tiers are reachable.
- `resolveCertificationSale` is called by six sale outlets and applies `requireRecords:true` to the payable premium.
- Night chain (`finance/lending-night.ts`) calls `auditComplianceFilings` (`:123`), `postFsaArcPlc` (`:127`) and `auditCertificationsNight` (`:132`).
- `assertOperationsLogState` and `assertAdvancedSystemsState` have live callers in `engine/state/invariants.ts:134,174`.

## Limits

No dispatcher path was executed and no 365-day season was run. Source-only reasoning establishes the premium horizon limit and the stale documentation, but cannot prove a certified sale settles a premium or that a persona-year is profitable.
