# Verification — `eqip` re-run

## Method

Read all non-test `lat.md/*.md` plus root README/CHANGELOG first (focus: `information-programs.md`, `enterprise-economics.md`, `compliance-trade.md`, `environmental-systems.md`, `agent-readiness.md`, `entity-readiness-implementation.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). Then re-derived behavior from direct source reads and searched every named helper for callers and persisted preapproval/cost seams.

## Caller search (source-verified)

| Symbol | Current caller(s) |
|---|---|
| `evaluateExtendedProgram` | `tools/registry/programs.ts:320` (disaster), `:487` (cost-share) |
| `extendedProgramPaymentCents` | `engine/programs.ts:432,447` |
| `allocateExtendedPrograms` | no production caller (re-export only) |
| `programStackingConflict` / `Allowed` | `programs.ts:300,432,469,692`; `leases.ts:1695,1699` |
| `eqipCoverCropRateCentsPerAcre` | exported from `calibrated-finance.ts:347` — **not called by the tool definition** (EQ-01) |
| `CALIBRATED_PROGRAMS.eqip` | `calibrated-finance.ts:349-350` band helpers only; tool uses inline literals |
| Persisted `eqip` preapproval marker / practice-cost record | none found in `programs.ts`, `advanced-systems.ts`, `certification.ts` (EQ-02, EQ-04) |

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| Tool definition, rate, lag, gates, response | source-verified | `tools/registry/programs.ts:117-129,429-583` |
| Gate implementation and payment math | source-verified | `engine/programs.ts:367-460` |
| Stacking table | source-verified | `engine/programs.ts:50-59,74-111` |
| Calibrated band/lag | source-verified | `engine/calibrated-finance.ts:325-333,346-352` |
| Night settlement | source-verified | `engine/finance/transfers-night.ts:204-267`; `finance-system.ts:134` |
| Design intent | committed-artifact | `lat.md/information-programs.md:29-31`; `lat.md/enterprise-economics.md:59-71` |
| Prior audit claims | historical | prompt family (this folder rewritten) |
| Dispatcher runs / cash at due day | runtime-probed | **none — not authorized** |

## Reconciliation

| Prior claim | Current status |
|---|---|
| EQIP advisory-only / no state record | RESOLVED |
| CRP stacking conflict missing | RESOLVED (eqip:crp in table and both handlers) |
| Real rejection codes missing | RESOLVED |
| Cost-share rate/lag match calibration | NOT REPRODUCED — EQ-01 |
| Cost derived from actual practice cost | NOT REPRODUCED — EQ-02 |
| Preapproval/conservation state-backed | NOT REPRODUCED — EQ-03, EQ-04 |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No dispatcher probe, `bun test`, check chain or live provider; no runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/programs.ts#evaluateExtendedProgram/#apply_grant/#programStackingConflict`, `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `engine/tax.ts#recordedTaxElectionAssetClass`, `engine/finance/transfers-night.ts#grantReceiptsNight`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 3 still open (EQ-01, EQ-02, EQ-03/EQ-04).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
