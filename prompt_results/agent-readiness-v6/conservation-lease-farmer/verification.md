# Verification and evidence classification

## Audit method

Source-first. Design docs were read before any prior report; current `src/farmbench` was then traced from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`/`invokeToolCore`, handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for live callers. No `bun test`, full check chain, live model provider, or dispatcher probe was run.

## Seed / ruleset / scenario / horizon record

| Item | Record | Evidence class |
|---|---|---|
| Seed executed | **None** — no runtime probe authorized or performed | n/a |
| Reference seeds cited | 1, 2, 3 (`lat.md/validity-evidence.md` committed reference-year artifact); v6 persona fallback `'3'` (`lat.md/scoring.md`) | committed-artifact |
| Ruleset | `realism_v1` — hard-coded in `src/farmbench/engine/facade.ts#endPhase` and passed to `catalogSystemOptions` | source-verified |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` (named landlord from `lease-shared.ts#NAMED_LANDLORD_ID`) | source-verified |
| Horizon | One 365-day crop year, 4 phases/day (README, `lat.md/scoring.md`) | source-verified |
| Committed reference outcome | seeds 1/2/3 profit −23,045,970 / −27,508,202 / −16,597,981 c; all unprofitable | committed-artifact |

## Evidence class per material claim

| # | Material claim | Class | Basis |
|---|---|---|---|
| 1 | Four land-enterprise tools are registered once each, provider-visible, exported in schemas | source-verified | `tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; `tools/registry.ts#TOOL_REGISTRY`, `TOOL_BY_NAME`, `isAgentAdmitted`, `exportToolSchemas` |
| 2 | Schemas admit `fieldId`/`field_id`, `kind`, `acres`, `enrollmentId`/`enrollment_id`, `dutyCode`/`duty_code` | source-verified | `input-schema-fallbacks.json#tools.*`; `input-schema-fallbacks.ts#fallbackArgKeysFor`, `toolArgSchema`; `registry.ts#validateToolArgs` path |
| 3 | Tools reachable in opening state, M/A/E for mutations, `*` for status | source-verified | `availableToolsForState`, `isToolAvailableInPhase`, no `available`/`prerequisite` on entries |
| 4 | Dispatch normalizes aliases and validates before invoking the real handler | source-verified | `runner/dispatcher.ts` lines 1346-1362 (`normalizeToolArgKeys`, `validateToolArgs`), 1556 (`tool.invoke`), 1575 (registered-code check) |
| 5 | Synchronous cash posting with once-key and balanced ledger | source-verified | `land-enterprises.ts#enrollLandEnterprise` → `ledger.ts#postLedgerEntry`, `accountBalanceCents(ledger,'cash')` |
| 6 | Payment and restriction are state-derived, not caller labels | source-verified | band from `LAND_ENTERPRISES[kind]`, proration from `clock.day`, `enterpriseUse` from `restrictsCropping` and committed acres |
| 7 | Full-acre conservation stops agronomy/planting | source-verified | `agronomy.ts#cropFullyCommittedForField` at 1334/2094; `registry-work-order-planting.ts:678` |
| 8 | Partial-acre conservation does **not** stop cropping | source-verified | `enrollLandEnterprise:276-292`; `zone-fanout.ts#rejectOversizedCroppingOrder` has no tool caller; `croppingFractionForField` has no caller |
| 9 | Hunting lease imposes no conservation restriction | source-verified | `LAND_ENTERPRISES.hunting_lease.restrictsCropping === false` |
| 10 | Duty honour is one-time with due-day and overdue guards | source-verified | `honourLandEnterpriseDuty` (`ALREADY_RESOLVED`, `DUTY_OVERDUE`, `UNKNOWN_DUTY`) |
| 11 | Night breach sweep and clawback have a live caller | source-verified | `events.ts#createEventSystem.run` line 1234; `dispatcher.ts:445` installs events system |
| 12 | Early exit claws back 20%, frees field, records a cycle | source-verified | `terminateLandEnterprise`, `EARLY_EXIT_CLAWBACK_SHARE`, `withLandEnterpriseCycles` |
| 13 | Same-year re-enrollment is blocked (historical Critical resolved) | source-verified | `enrollLandEnterprise:218-229`, `assertLandEnterpriseState:1934-1956` |
| 14 | Year-boundary expiry frees the field | source-verified | `sweepExpiredLandEnterprises`, called from enroll and Night sweep |
| 15 | Status and observation expose full alerts, bands, clawback previews | source-verified | `landEnterpriseStatusView`, `observe.ts:596/712`, `observe-views.ts:5057` |
| 16 | NAV counts payment once; memo bucket excluded from totals | source-verified | `scoring.ts#collectRawSums:824`, `#assembleNav:947/997/949-971/1004-1007`, `navAssetTotalCents`/`navLiabilityTotalCents` |
| 17 | Docs agree with NAV exclusion (historical F1 resolved) | source-verified (docs) | `lat.md/scoring.md:13,41`, `lat.md/validity-evidence.md:23` |
| 18 | Invariants validate land-enterprise state and cycles | source-verified | `invariants-extra.ts#assertLandEnterpriseState`, called at `invariants.ts:152` |
| 19 | Rejections roll back (state unchanged) | source-verified | handlers return original `state`; dispatcher commits only `result.state` |
| 20 | 365-day persona run reaches terminal state without harness fault | **not verified** — no runtime probe | source-only audit cannot establish runtime success |
| 21 | Persona profitability (turning a profit) | **not verified**; source arithmetic unfavourable | 6,500/2,500 c per acre/year bands; committed reference seeds all unprofitable |
| 22 | Prior audit findings | historical | prompt's "Current implementation notes"; re-derived above |

## What could not be proven

- **Runtime behavior.** Per operator instruction, no fixed-seed dispatcher probe was executed. Source-only evidence can establish a defect or an impossibility (e.g. the dead acres gate, the cycle guard blocking a second same-year cycle), but it cannot prove that a public-dispatcher path succeeds at runtime. All stage verdicts are therefore technical-support verdicts from static evidence.
- **Persona profitability.** No source or artifact demonstrates positive profit for a land-income-only strategy within 365 days. The published payment bands and the committed unprofitable reference seeds point the other way; this is reported separately from technical support.
- **Partial-acre harvest volume.** The exact harvested bushels on a partially enrolled field depend on runtime work orders and crop state; the audit establishes only that no tool call enforces the croppable-acre limit.

## Trace-completeness checklist

For each of the seven stages the following were recorded in its document: public tool/action and exact schema; registration and availability predicate; handler; engine mutation; scheduler/Night caller; persisted state and invariants; observation/alert; ledger/NAV settlement; exact source symbol; evidence class; and an evidence matrix. Where an item did not apply (e.g. no scheduler at enrollment, no ledger at honour), that is stated explicitly.

## Safety and scope attestation

- No source, test, catalog, config or `lat.md/` file was modified.
- No tests, check chain, CI checks, or model-provider calls were made.
- No subagents or nested helper agents were spawned.
- All deliverables live only in `prompt_results/agent-readiness-v6/conservation-lease-farmer/`.
