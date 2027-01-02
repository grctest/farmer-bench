# Verification

Source-only verification pass, 2026-12-29. Every check below is
`source-verified`; no `runtime-probed` claim is made. No source, test, catalog,
config or `lat.md/` file was modified.

## 1. Prompt-cited anchors

| Anchor | Present | Occurs beyond declaration | Notes |
|---|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` | yes | yes (via `ecosystemEnrollmentRecord`) | practice + crop id gate |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` | yes | yes (`programs.ts` season tool, `scripted.ts`) | one-year contract wrapper |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes (`advanced-systems.ts` verify tool) | state-backed integrity path |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | yes (`verifyEcosystemCredits`, `ecosystemNavCents`, `pricing`) | catalog-only price |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | yes (`cancelEcosystemEnrollmentRecord`, `ecosystemPendingClawbackCents`) | clawback helper |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | yes (`registry.ts` assembly) | enroll/verify/settle/get |
| `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` | yes | yes | cancel handler |
| `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` | yes | yes | season enrollment |

Also re-checked from the prompt's implementation note:
`tax.ts#applyTaxElection`, `programs.ts#fsaElectionDayFor`,
`certifications.ts#certificationHabitatWorkRecorded`,
`events.ts#activeHazardCount` all resolve. They are outside this entity's loop
and are recorded as present only.

## 2. Symbols verified and their live callers

| Symbol | File | External caller(s) |
|---|---|---|
| `ecosystemPracticeEligible` | `engine/ecosystem-markets.ts` | `ecosystemEnrollmentRecord` (internal) |
| `ecosystemEnrollmentGuards` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `programs.ts` |
| `ecosystemEnrollmentRecord` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `ecosystemEnrollmentRecordForSeason` | `engine/ecosystem-markets.ts` | `programs.ts`, `runner/scripted.ts` |
| `verifyEcosystemCreditsFromState` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `ecosystemSettlementCents` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `financial-lifecycle.ts`, `observe-views.ts` |
| `ecosystemCreditsNavCents` | `engine/ecosystem-markets.ts` | `engine/scoring.ts` |
| `ecosystemNavCents` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` (get_ecosystem_markets) |
| `ecosystemPendingClawbackCents` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `cancelEcosystemEnrollmentRecord` | `engine/ecosystem-markets.ts` | `programs.ts` (cancel tool) |
| `expireEcosystemRecordsForState` | `engine/ecosystem-markets.ts` | `engine/compliance.ts#sweepComplianceFilings` |
| `ecosystemRecordExpired` | `engine/ecosystem-markets.ts` | `financial-lifecycle.ts` |
| `ecosystemCreditsSettled` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `observe-views.ts`, `scoring.ts`, `profit-opportunities.ts` |
| `ecosystemSettlementMarker` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `ecosystemSettlementOnceKey` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `financial-lifecycle.ts` |
| `ecosystemYearsHeld` | `engine/ecosystem-markets.ts` | `programs.ts` cancel, `ecosystemPendingClawbackCents` |
| `ecosystemEvidenceValid` | `engine/ecosystem-markets.ts` | internal verify paths |
| `ecosystemFieldPracticeEligible` | `engine/ecosystem-markets.ts` | both enrollment handlers, `verifyEcosystemCreditsFromState` |
| `ecosystemEnrollmentDuplicate` / `ecosystemStackingConflict` | `engine/ecosystem-markets.ts` | `ecosystemEnrollmentGuards`, `verify*` |

## 3. `lat.md` anchors checked

| Doc anchor | Resolves | Consistent with source |
|---|---|---|
| `lat.md/marketing-channels.md#Ecosystem markets` | yes (line 69) | mostly; "settled inside a season" is contradicted by EC-05 |
| `lat.md/finance.md` | yes | ledger / Night sequencing claims hold |
| `lat.md/enterprise-economics.md#Ancillary income` | yes | NAV and ancillary income framing holds |
| `lat.md/tool-catalog.md` | yes | lists `advancedSystemsToolEntries` coverage |
| `lat.md/tool-plumbing.md` | yes | no dedicated ecosystem handler section |
| `lat.md/tools.md` | yes | registry filters match source |

## 4. Registration and surface checks

| Check | Result |
|---|---|
| Exactly one registry entry per tool name | Pass — `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` (`advanced-systems.ts`); `enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment` (`programs.ts`) |
| Provider-visible (no placeholder, not `agentSafe:false`) | Pass |
| `availableToolsForState` admits them | Pass — no `available` / `prerequisite` gate; season + cancel are `M/A/E`, the rest `*` |
| Schema admits every handler-read argument | Mostly — `verify_ecosystem_credits` declares `field_id` but only reads `fieldId` (EC-12) |
| No caller price argument accepted | Pass |
| Phase lock / capacity / inventory / cash prerequisites | No hidden state; only `cashCents >= feeCents` at enrollment |
| Night caller for `expireEcosystemRecordsForState` | Pass — `sweepComplianceFilings` (`compliance.ts`) and `advanceFinancialLifecycles` |
| Live settlement ledger account | Pass — `other_income` in `CHART_OF_ACCOUNTS` |
| NAV bucket | Pass — `ecosystemCredits` holding 1.0 / forced 0.5, reconciled in `scoring.ts` |
| State invariant coverage | Partial — id/date/percent checks present; no one-active-record-per-field-year assertion (EC-02) |
| Exported observation deadline | Present (`ecosystem:end:<id>`) but outside the 60-day horizon for in-season enrollments (EC-05) |

## 5. Committed artifacts consulted (context only, not current status)

| Artifact | Use |
|---|---|
| `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/probes/probe-ecosystem-loop.seed1.out` | Dated seed-1 scenario (F-001, 40 ac, program terms); opening-scenario reference only |
| `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/findings-and-fixes.md` | Prior finding lineage (`F1`–`F10`) |

Neither artifact was taken as proof of today's behaviour; every finding was
re-derived from the current `src/` tree.

## 6. Checks not run

- No `bun test`, no full check chain.
- No fixed-seed dispatcher probe (no operator authorization).
- No live model provider.
- Result: every claim is `source-verified`; runtime status remains un-probed,
  though the EC-01 path is impossible by construction in the current source.

## Summary

- Anchors checked: 10 cited + 4 implementation-note anchors
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0

---

# Post-implementation verification (2027-01-01)

Runtime verification of the fixes through targeted tests (no full suite, no
golden/reference regeneration).

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` | **23 pass, 0 fail** — new EC-01..EC-13 regression suite |
| `bun test tests/ecosystem-evidence.test.ts` | **9 pass, 0 fail** (dispatcher flow updated to supply the third-party PASS outcome) |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts tests/unit/engine/enh-eco-clawback.test.ts tests/unit/engine/ecosystem-sales-readiness.test.ts` | **17 pass, 0 fail** |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts tests/unit/engine/crp-carbon-double-dip.test.ts tests/unit/engine/enh-slice-15b.test.ts` | **31 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts tests/unit/engine/w9-environmental-externalities.test.ts` | **47 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/programs-eco-biodiversity.test.ts tests/unit/engine/ecosystem-sales-readiness.test.ts tests/unit/engine/ecosystem-settlement-once.test.ts tests/unit/agent-readiness-v2-crossfile.test.ts` | all ecosystem tests pass; 2 unrelated failures remain in the shared crossfile file (`sheep F6/N1 herd-work > trim`, `sheep F8 grazing rotation wiring > rotate_pasture`, both outside this entity) |
| `bun test tests/unit/agent-readiness-v2-crossfile.test.ts -t "ecosystem verification binds"` | **1 pass, 0 fail** |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts -t "ecosystem"` | **3 pass, 0 fail** (in-season expiry/auto-settle, season tool reachable, clawback standing) |
| `bunx biome check <9 touched files>` | **0 errors, 15 pre-existing warnings** |
| `bunx tsc --noEmit -p tsconfig.eco-carbon-tmp.json` (scoped tsconfig over the touched files) | environment-limited: no diagnostics emitted, did not finish within 600 s and was stopped |

Unrelated pre-existing failures observed while running neighbouring files (not
caused by this change set, not fixed here): `tests/unit/fail-closed-evidence.test.ts`
(appeal / receiving-inspection cases), `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`
(energy-meter / power-export cases), `tests/unit/engine/enh-slice-15.test.ts`
(proof-of-loss document case), and the two sheep cases in
`tests/unit/agent-readiness-v2-crossfile.test.ts`.

## What the new regression suite exercises

- EC-01: a completed `plant` work order verifies without an operator filing; a
  field with no completed practice rejects (`invalid_evidence` /
  `no_filed_practice:cover_crop`).
- EC-02: `ecosystemSettlementOnceKey` is `ecosystem:F-001:<year>` for two
  distinct records; the state invariant rejects two live claims on one
  field-year.
- EC-03: verified-unsettled cancel = 0 clawback and no `fines` posting;
  verified-settled cancel = 2× quote; the pending projection agrees.
- EC-04: caller `measurementUncertaintyPct` ignored and echoed; model
  uncertainty floor gives 12.6 credits (not 14); a cropId contradicting the
  field stand is refused with `crop_stand_mismatch`.
- EC-05: season contract ends year 0 day 365; catalog contract keeps
  `contract_years` × `addYears`.
- EC-06: year 0 and year 1 settle under distinct once keys; a same-year re-settle
  returns `ALREADY_SETTLED`.
- EC-07/08: observation `sales.ecosystem` slice survives with a quote and a
  status-aware `enablingTool`; the catalog publishes the season option.
- EC-09/11: annual enrollment of an unpractised field is refused before the fee
  posts and names `plant_field`.
- EC-10: every `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` kind has a catalog row.
- EC-12: `field_id` / `logged_actions` aliases verify the record.
- EC-13: settlement pays the verification quote; the NAV fallback ignores a
  record with a ledger settlement once key.

## Golden / reference impact

No golden or reference artifact was regenerated. Behavioural changes make
prior snapshots from the old paths stale: settlement now pays the verification
quote, later contract years settle under distinct field-year keys, season
contracts expire on day 365, and the invariant rejects overlapping field-year
claims. Regenerate those artifacts with the normal pipeline before comparing.
