# Verification — `eco-water-quality` re-run

## Method

Read all non-test `lat.md/*.md` plus root README/CHANGELOG first (focus: `plan-prompts.md`, `marketing-channels.md`, `environmental-systems.md`, `enterprise-economics.md`, `compliance-trade.md`, `agent-readiness.md`, `entity-readiness-implementation.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). Then re-derived behavior from direct source reads and searched every named helper for callers.

## Caller search (source-verified)

| Symbol | Current caller(s) |
|---|---|
| `ecosystemPracticeEligible` | `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:137`) |
| `ecosystemEnrollmentRecordForSeason` | `tools/registry/programs.ts:829`; `runner/scripted.ts:1076` |
| `verifyEcosystemCreditsFromState` | `tools/registry/advanced-systems.ts:1713` |
| `ecosystemCreditPaymentCents` | `advanced-systems.ts:1783`; `financial-lifecycle.ts:257`; `ecosystem-markets.ts:277,324,584,603,620` |
| `ecosystemPermanenceClawback` | `ecosystem-markets.ts:421,648`; via `cancel_ecosystem_enrollment` (`programs.ts:940`) |
| `programStackingAllowed` / `programStackingConflict` | grant/ARC/CRP paths only — **no ecosystem caller** (EW-01) |
| `soilTestResultAvailable` | soil-test domain (`lat.md/information-programs.md:53`) — **no ecosystem caller** (EW-03) |

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| Catalog row (practice, crops, fee, term, price, unit) | source-verified | `catalog/data/ecosystem-markets/programs.json` |
| Practice/crop gate and enrollment | source-verified | `ecosystem-markets.ts:89-100,137-141,211-294`; `programs.ts:773-903` |
| Evidence path | source-verified | `advanced-systems.ts:1667-1747`; `ecosystem-markets.ts:174-200,336-388` |
| Payment, clawback, stacking | source-verified | `advanced-systems.ts:1749-1829`; `programs.ts:905-1015`; `engine/programs.ts:74-111` |
| Design intent | committed-artifact | `lat.md/marketing-channels.md:53-59`; `lat.md/environmental-systems.md:15-21`; `lat.md/information-programs.md:53` |
| Prior audit claims | historical | pre-existing prompt family (this folder rewritten) |
| Dispatcher runs, cash at settlement | runtime-probed | **none — not authorized** |

## Reconciliation

| Prior claim | Current status |
|---|---|
| Caller label substitutes for catalog row | RESOLVED |
| Hand-built verification flags accepted | RESOLVED |
| Caller price sets credit payment | RESOLVED |
| Acre-year stacking enforced | NOT REPRODUCED — EW-01 (High) |
| Soil-test evidence authority | NOT REPRODUCED — EW-03 |
| Duplicate enrollment fails safely | NOT REPRODUCED — EW-02 |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No dispatcher probe, `bun test`, check chain or live provider; no runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 4 still open (EW-01, EW-02, EW-03, EW-04).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
