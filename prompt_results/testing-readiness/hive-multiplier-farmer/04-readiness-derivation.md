# Stage 4 - Readiness derivation and pollination truth

Test question: is readiness derived from persisted colony state rather than caller flags, and can a phantom hive earn a pollination fee or honey lot?

Verdict: **PASS with F-28-02**. The cited anchor `deriveSplitReady` is stale; the concept is owned by `splitGate`.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| `deriveSplitReady` does not exist | `grep deriveSplitReady` over `src/farmbench` returns no match | source-verified |
| Current owner of split readiness | `src/farmbench/engine/apiary-gates.ts#splitGate` (93-130), fed by persisted colony fields and the clock | source-verified |
| Invariant rejects duplicate colony ids and invalid conditions | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` reaches `invariants-livestock.ts#assertLivestock` (566-637): per-colony bounds and the high-water check | source-verified |
| Effective hives weight health and placement only | `src/farmbench/engine/bees.ts#effectiveHives` (781-795): population > 0, `healthPct/100 x placementFactor` - no queenright filter | source-verified |
| Pollination factor follows effective hives | `#pollinationFactor` (688-713) | source-verified |
| Honey accrual follows population and health | `#updateColony` (410-439): `nectarFlow x population/10000 x health/100 x forage` | source-verified |
| Queenless colonies lose population on the daily tick | `bees.ts` lines 1177-1183 (`queenlessMortalityRate`) and 1322-1323 | source-verified |

## Trace

Readiness: the agent reads `get_apiary_quality`; split readiness comes from `splitGate` over persisted queen status, population, health, withdrawal, syrup, recovery and clock day. No caller flag is accepted, so a caller cannot claim ready.

Phantom hive: a daughter created by a split is a real entry with real population and honey, so it is not a phantom in the identity sense - the invariant sees it and the id is unique and above the mark. But it is queenless, and `effectiveHives` still credits it at full health weight for pollination coverage; honey accrual is population-weighted, so the daughter earns roughly half a colony's honey while the parent loses half. The net honey from one split is ~unchanged, while the pollination credit roughly doubles until the daughter is requeened (then it is legitimate) or dies from queenless mortality.

## Stale anchor

`deriveSplitReady` is cited by the prompt but absent; the concept is genuinely present as `splitGate`, so per the audit rule this is recorded as a stale reference only, not a finding.

## Why this is a pass

Identity and readiness are both state-derived and invariant-guarded; no caller boolean can create a colony or declare a split ready. The queenless weighting is an economic soft spot, recorded as F-28-02.
