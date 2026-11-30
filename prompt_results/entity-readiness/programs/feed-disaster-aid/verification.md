# Verification — `feed_disaster` re-run

## Method

Read all non-test `lat.md/*.md` plus root README/CHANGELOG first (focus: `information-programs.md`, `enterprise-economics.md`, `compliance-trade.md`, `finance-night.md`, `agent-readiness.md`, `remediation-state.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). Then re-derived behavior from direct source reads and searched callers of every named helper.

## Caller search (source-verified)

| Symbol | Current caller(s) |
|---|---|
| `evaluateDisasterAid` | `tools/registry/disaster-aid.ts:143` (`claim_disaster_aid`) |
| `recordAidFiling` | `tools/registry/logistics.ts:2063` (`file_disaster_aid_documents`) |
| `aidFilingFor` | `disaster-aid.ts tool:120`; `quotes.ts:862` (status) |
| `farmAcreageForAid` | `disaster-aid.ts tool:151`; `quotes.ts:873` |
| `FORAGE_DISASTER_EVENTS` | `engine/disaster-aid.ts:174` only — **not** used by `apply_grant` or the status tool (FD-01, FD-03) |
| `DISASTER_AID_RATES_CENTS.feed` / `POOLS.feed` | `tools/registry/programs.ts:75-76`; `tools/registry/disaster-aid.ts:9,140`; `quotes.ts:855` |
| `grantReceiptsNight` | `finance-system.ts:134` |

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| Program definition, rate, pool, lag | source-verified | `programs.ts:54-107`; `engine/disaster-aid.ts:21-48` |
| Event/notice/document/acre gates | source-verified | `engine/disaster-aid.ts:147-278` |
| Filing tool and prerequisites | source-verified | `logistics.ts:2012-2075`; `disaster-aid.ts tool:43-68` |
| Dedupe, due day, ledger and Night settlement | source-verified | `disaster-aid.ts tool:70-78,191-249`; `finance/transfers-night.ts:204-267` |
| Status tool event/pool defect | source-verified | `quotes.ts:842-893` vs `engine/disaster-aid.ts:12-19` |
| Design intent | committed-artifact | `lat.md/information-programs.md:25-32`; `lat.md/finance-night.md:33-39`; `lat.md/enterprise-economics.md:27-33` |
| Prior audit claims | historical | prompt family (this folder rewritten) |
| Dispatcher results / cash at due day | runtime-probed | **none — not authorized** |

## Reconciliation

| Prior claim | Current status |
|---|---|
| “catalogue label pays on request” | RESOLVED for `claim_disaster_aid`; NOT resolved for `apply_grant` (FD-01) |
| Caller-supplied rate | RESOLVED |
| Missing 45-day lag | RESOLVED |
| State-backed loss | PARTIAL — filing is caller-declared (FD-02) |
| Notice deadline and pool disclosed | PARTIAL — wrong event set and stale pool (FD-03) |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No dispatcher probe, `bun test`, check chain or live provider; no runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/events.ts#activeHazardCount`, `engine/credit.ts#emergencyMicroDistressReason`, `engine/finance/transfers-night.ts#grantReceiptsNight`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 2 still open (FD-01, FD-02/FD-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
