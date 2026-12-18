# Verification

This audit was source-only. No test, check chain, dispatcher probe or live model provider was run, per the operator constraints. No file under `src/`, `tests/`, `lat.md/` or configuration was modified.

## Method

1. Read every non-test Markdown file directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the design-doc pass).
2. Formed current-source findings before consulting any prior report. The v6 archive at `/tmp/opencode/agent-readiness-v6-archive/` contains no folder for this scenario (only `chicken-farmer`), so no prior report was read.
3. Read the owners of every named symbol in the prompt and grepped for their callers: registry entries, availability predicates, handlers, engine mutations, Night callers, invariants, observation and scoring.
4. Derived arithmetic from published constants in source (transition days, credit rates, fees, caps, proration).
5. Read committed artifacts (`docs/reference/scripted-year-baseline.json`, `docs/reference/tools/*.json`) and labelled them `committed-artifact`, never as proof of current runtime behavior.

## Named-symbol check (prompt section 4)

| Symbol | Found | Live caller / status |
|---|---|---|
| `certifications.ts#createCertificationApplication` | yes | `apply_certification` handler |
| `certifications.ts#certificationDaysRemaining` | yes | tool readout |
| `certifications.ts#certificationUnreachableThisRun` | yes | apply gate, readout, welfare/grass-fed views |
| `certifications.ts#certificationRecordsComplete` | yes | sale premium gate, Night audit, packet, observation |
| `certifications.ts#auditCertificationsNight` | yes | `finance/lending-night.ts#settlementSweepsNight:132-144` |
| `certifications.ts#resolveCertificationSale` | yes | six sale outlets |
| `operations-log.ts#withAutoRecordedWorkOrders` | yes | `tools/registry/scheduler.ts:1136` |
| `operations-log.ts#recordsDue` | yes | `get_records_status`, alerts |
| `operations-log.ts#operationsLogCoverage` | yes | `get_records_status`, verification fields |
| `operations-log.ts#loggedActionsFor` | yes | `verificationEvidenceForState` |
| `registry/scheduler.ts#schedulerToolEntries` | yes | registers `get_action_capacity`, order lifecycle, `verify_field`, resume tools |
| `verification.ts#evaluateVerificationCheck` | yes | `verify_field` |
| `engine/commands.ts#executeCommand` | yes | **no tick caller** - documented `@intentional-unwired`; machine logging uses `recordCompletedWorkOrder` |
| `ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | `verify_ecosystem_credits` |
| `ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | settlement quote, NAV, auto-settle |
| `ecosystem-markets.ts#ecosystemPendingClawbackCents` | yes | `get_ecosystem_markets` |
| `ecosystem-markets.ts#expireEcosystemRecordsForState` | yes | `compliance.ts#sweepComplianceFilings:321` |
| `ecosystem-markets.ts#ecosystemNavCents` | yes | `get_ecosystem_markets`, scoring helper |
| `registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | ecosystem, negotiation, options, climate, competitors, human baselines |
| `registry/programs.ts#programsToolEntries` | yes | `apply_grant`, `apply_eqip_preapproval`, season ecosystem enroll, cancel, document closure |
| `programs.ts#postFsaArcPlc` | yes | `settlementSweepsNight:129` |
| `programs.ts#fsaEligibility` | yes | election, `fsaEligibilityForState`, readout |
| `programs.ts#programStackingConflict` | yes | grant, CRP, EQIP, ecosystem conflict checks |
| `programs.ts#allocateExtendedPrograms` | yes | engine helper/read path |
| `programs.ts#crpEnrollmentEffects` | yes | `enroll_crp` result |
| `finance/lending-night.ts#settlementSweepsNight` | yes | Night composer |
| `finance/transfers-night.ts#crpRentalNight` | yes | `finance-system.ts:177` |
| `markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | `sell_spot` |
| `market-channels.ts#marketChannelsToolEntries` | yes | `sell_direct` and other direct channels |
| `market-sale-paths.ts#settledLotPriceCents` | yes | six sale handlers |
| `compliance.ts#sweepComplianceFilings` | yes | `settlementSweepsNight:120` |
| `compliance.ts#auditComplianceFilings` | yes | `settlementSweepsNight:125` |
| `invariants-extra.ts#assertOperationsLogState` | yes | invariant hub (`invariants.ts:159`) |
| `invariants-advanced-systems.ts#assertAdvancedSystemsState` | yes | invariant hub |
| `observe.ts#buildObservation` | yes | dispatcher observation |
| `tool-codes.ts#classifyToolError` / `#canonicalToolCode` | yes | dispatcher error mapping |
| `ledger.ts#postLedgerEntry` | yes | every settlement |
| `scoring.ts#scoreFarmRun` | yes | run score |

## What could not be verified and why

- **Dispatcher success of any call** - a fixed-seed public-dispatcher probe was not authorised. Statements such as "enroll -> verify -> settle is reachable" are source-derived: the registry entry, the phase gate and the handler path exist and no hidden prerequisite was found. They are not runtime-proved.
- **Seed-specific outcomes** - no seed was dispatched. The recorded persona configuration (seed 1, realism_v1, standard opening, 365 days) is a plan, not a run.
- **Current runtime hashes, golden shards or reference-year regeneration** - not run (no tests).
- **Whether the committed reference artifact still matches today's source** - not re-run. It is used only as dated economic evidence.
- **Catalog semantics of `organic_transitional` in past versions** - the current catalog is the authority here; the prompt's note that the pollinator 3-year/18% values are stale was confirmed against the current 0-year/6% row.

## Reviewer re-checks (read-only)

```sh
# transition arithmetic
grep -n "certificationUnreachableThisRun" -A6 src/farmbench/engine/certifications.ts
# premium proration
sed -n 275,335p src/farmbench/engine/certifications.ts
# per-day audit draw
sed -n 627,650p src/farmbench/engine/certifications.ts
# audit schedule disclosure
sed -n 42,75p src/farmbench/tools/registry/certification.ts
# Night wiring
grep -n "auditCertificationsNight\|postFsaArcPlc\|sweepComplianceFilings\|auditComplianceFilings" src/farmbench/engine/finance/lending-night.ts
# annual vs season ecosystem guards
sed -n 2043,2192p src/farmbench/tools/registry/advanced-systems.ts
sed -n 1588,1622p src/farmbench/tools/registry/programs.ts
# settle/cancel handler reads recordId
grep -n "recordId" src/farmbench/tools/registry/advanced-systems.ts src/farmbench/tools/registry/programs.ts
# recordId missing from provider key set
grep -n "recordId" src/farmbench/tools/input-schema-fallbacks.ts
# unbound log entry accepted
sed -n 199,248p src/farmbench/engine/operations-log.ts
sed -n 599,626p src/farmbench/engine/verification.ts
# practice -> required actions
sed -n 14,27p src/farmbench/catalog/ecosystem-markets.ts
# committed economic anchor
python3 -c "import json;d=json.load(open('docs/reference/scripted-year-baseline.json'));print([(a['seed'],a['profitCents'],a['profitable'],a['harvestedCropLots']) for a in d['attempts']])"
```

## Claim-to-evidence map

| Claim in this report | Evidence |
|---|---|
| Organic cannot certify in 365 days | source: `certificationUnreachableThisRun`, `transition_years: 3`; arithmetic `3*365 > 364` |
| Transitional certifies on application | source: `createCertificationApplication` (`transitionDays === 0` -> `certified`) |
| Premium proration compares acres to sale units | source: `certifications.ts:324-331`; call sites pass `saleUnits: quantity` |
| Chunked sales bypass the proration | source: `certificationPremiumPct` is per-call; no cumulative cap persisted |
| Practice evidence is forgeable | source: `fileOperationsLog` + `evaluatePracticeEvidence` + `ecosystemFieldPracticeEligible` |
| Settle/cancel lack `recordId` in schema | source: no schema/fallback entry; committed `docs/reference/tools/ecosystem-markets.json` settle input |
| Audit probability is per-day | source: `certificationAuditFires` coordinate includes `clock.day`; `seededAuditSchedule` loops 1..365 |
| Sale path lacks the annual audit marker | source: `resolveCertificationSale` has no `certification_audited:` check |
| Annual enroll lacks duplicate/stacking guards | source: `enrollEcosystemTool` vs `enroll_ecosystem_market_season` |
| Auto-expiry cannot fire in one year | source: `ends = start + contractYears`, `ecosystemRecordExpired`; season term is 1 year |
| Reinstatement is reachable | source: `reinstate_certification` in `compliance.ts:1042` |
| CRP needs a program-eligible parcel | source: `enroll_crp` gate; `parcels.json` features |
| Reference baseline is unprofitable on 3 seeds | committed artifact `docs/reference/scripted-year-baseline.json` |
| Certification scenario paid no visible premium | committed artifact: identical profit/NAV with `pulse_grain_sale` |
| FSA payment day 215, report 137, election basis 30 | source: `programs.ts:122-127`, `calibrated-finance.ts:286-334` |
