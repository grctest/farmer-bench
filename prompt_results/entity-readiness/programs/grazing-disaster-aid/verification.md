# Verification — `grazing_disaster` re-run

## Method

Read all non-test `lat.md/*.md` plus root README/CHANGELOG first (focus: `information-programs.md`, `environmental-systems.md`, `enterprise-economics.md`, `compliance-trade.md`, `finance-night.md`, `agent-readiness.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). Then re-derived behavior from direct source reads and searched every named helper for callers.

## Caller search (source-verified)

| Symbol | Current caller(s) |
|---|---|
| `FORAGE_DISASTER_EVENTS` | `engine/disaster-aid.ts:174` only — not used by `apply_grant` or status tool (GD-01, GD-03) |
| `evaluateDisasterAid` | `tools/registry/disaster-aid.ts:143` |
| `recordAidFiling` | `tools/registry/logistics.ts:2063` |
| `aidFilingFor` | `disaster-aid.ts tool:120`; `quotes.ts:862` |
| `farmAcreageForAid` | `disaster-aid.ts tool:151`; `quotes.ts:873` |
| `disasterAidDedupeKey` | `disaster-aid.ts tool:191` |
| `DISASTER_AID_POOLS_CENTS.grazing` | `programs.ts:88`; `disaster-aid.ts tool:9,140`; `quotes.ts:855` |
| Cross-program/insurance recovery check | none found in `engine/disaster-aid.ts`, insurance Night path, or tool handlers (GD-04) |

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| Distinct grazing definition, rate, pool, documents | source-verified | `programs.ts:81-93`; `engine/disaster-aid.ts:22-45`; `disaster-aid.ts tool:25-29` |
| Event/notice/document/acre/pool gates | source-verified | `engine/disaster-aid.ts:147-278` |
| Filing, prerequisites, dedupe, lag | source-verified | `logistics.ts:2012-2075`; `disaster-aid.ts tool:43-78,120-249` |
| Night settlement | source-verified | `finance/transfers-night.ts:204-267`; `finance-system.ts:134` |
| Status defects | source-verified | `quotes.ts:842-893` vs `engine/disaster-aid.ts:12-19` |
| Design intent | committed-artifact | `lat.md/information-programs.md:29`; `lat.md/environmental-systems.md:9-21`; `lat.md/finance-night.md:33-39` |
| Prior audit claims | historical | prompt family (this folder rewritten) |
| Dispatcher runs / cash | runtime-probed | **none — not authorized** |

## Reconciliation

| Prior claim | Current status |
|---|---|
| Grazing is a copy of feed aid | RESOLVED (distinct rate/pool/docs); residual GD-04 on shared losses |
| Caller amount accepted | RESOLVED on claim path; NOT resolved on `apply_grant` (GD-01) |
| Event/notice/document gates | PRESENT on claim path; bypassed by `apply_grant` (GD-01) and weakened by self-attested filing (GD-02) |
| Status disclosure | PARTIAL — wrong events/static pool (GD-03) |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No dispatcher probe, `bun test`, check chain or live provider; no runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR`, `engine/water-operations.ts#applyReplantFieldCompletion`, `engine/finance/transfers-night.ts#grantReceiptsNight`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 2 still open (GD-01, GD-04).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
