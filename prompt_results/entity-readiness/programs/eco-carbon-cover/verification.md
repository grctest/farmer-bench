# Verification — `eco-carbon-cover` re-run

## Method

Read all non-test `lat.md/*.md` plus root README/CHANGELOG first (focus: `plan-prompts.md`, `agent-readiness.md`, `marketing-channels.md`, `entity-readiness-implementation.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). Then re-derived current behavior from direct source reads and searched callers of every named helper.

## Caller search (source-verified)

| Symbol | Current caller(s) |
|---|---|
| `ecosystemPracticeEligible` | `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:137`) |
| `ecosystemEnrollmentRecordForSeason` | `tools/registry/programs.ts:829`; `runner/scripted.ts:1076` |
| `verifyEcosystemCreditsFromState` | `tools/registry/advanced-systems.ts:1713` |
| `ecosystemCreditPaymentCents` | `advanced-systems.ts:1783`; `financial-lifecycle.ts:257`; `ecosystem-markets.ts:277,324,584,603,620` |
| `ecosystemPermanenceClawback` | `ecosystem-markets.ts:421,648`; live via `cancel_ecosystem_enrollment` (`programs.ts:940`) |
| `expireEcosystemRecordsForState` | `engine/compliance.ts:250` |
| `ecosystemCreditsNavCents` | `engine/scoring.ts:154` |
| `programStackingAllowed` | `programs.ts` grant/ARC paths and `leases.ts:1699` — **no ecosystem caller** (EC-02) |

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| Catalog terms and provenance | source-verified | `catalog/data/ecosystem-markets/programs.json` |
| Enrollment, fee and record seam | source-verified | `advanced-systems.ts:1538-1663`; `programs.ts:773-903` |
| State-backed verification | source-verified | `advanced-systems.ts:1667-1747`; `ecosystem-markets.ts:174-200,336-388` |
| Catalog-price settlement and once-guard | source-verified | `advanced-systems.ts:1749-1829`; `ecosystem-markets.ts:477-564` |
| Clawback and NAV bucket | source-verified | `programs.ts:905-1015`; `ecosystem-markets.ts:390-409,590-653`; `scoring.ts:154` |
| Design intent (evidence integrity, short-term contract) | committed-artifact | `lat.md/marketing-channels.md:53-59`; `lat.md/agent-readiness.md:93-99`; `lat.md/environmental-systems.md:39-43` |
| Prior audit claims | historical | pre-existing folder (fully rewritten) |
| Dispatcher results, cash at settlement | runtime-probed | **none — not authorized** |

## Reconciliation

| Prior claim | Current status |
|---|---|
| `verifyEcosystemCreditsFromState` unwired | RESOLVED (`advanced-systems.ts:1713`) |
| Caller `practiceVerified`/`loggedActions` accepted | RESOLVED (closed schema + state evidence) |
| Caller price controls payment | RESOLVED (catalog price only) |
| 3–5 year term blocks in-season settlement | RESOLVED (season tool forces 1 year) — residual EC-03 (permanence mismatch) |
| Duplicate enrollment / acre-year stacking | CONFIRMED gaps (EC-01, EC-02) |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No dispatcher probe, `bun test`, check chain or live provider was run; no runtime success is claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 3 still open (EC-01, EC-02, EC-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
