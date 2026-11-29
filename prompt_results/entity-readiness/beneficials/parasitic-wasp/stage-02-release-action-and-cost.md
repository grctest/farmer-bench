# Stage 2 — Release action and cost (`parasitic_wasp` re-run)

**Stage verdict:** Partially functional — cash path live; persisted-lot path unreachable; advertised id not returned.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `release_beneficials` phase M/A/E, domain field_work (`field-work.ts:1340-1347`); required args limited to fieldId/beneficialId (`registry.ts:339-342`). | source-verified |
| Reachable | Engine checks field, product, crop compatibility, 6-active cap, lot and cash in that order (`beneficials.ts:126-163`). | source-verified |
| Executed | Handler calls `releaseBeneficials` with no options (`field-work.ts:1359-1364`); returns original `state` on every failure (1388). | source-verified |
| Effective | Debit `crop_protection` / credit `cash` for 2600¢/acre × field acres (`beneficials.ts:157-186`); dated release with target guild and `untilDay = min(365, day+25)` (167-173). | source-verified |
| Observable | Success data has costCents and suppression but no releaseId or lotId (`field-work.ts:1373-1386`). | source-verified |
| Settled | Cash recomputed from ledger via `accountBalanceCents` (`beneficials.ts:200-203`); no receivables/inventory on cash path. | source-verified |
| Repeatable | Repeats charge again up to the cap; no dedupe guard (BEN-10). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Charge and ledger posting | `beneficials.ts:157-186` | source-verified | Reproduces |
| Dated release + window | `beneficials.ts:167-173` | source-verified | Reproduces |
| Six-release cap | `beneficials.ts:137-143` | source-verified | Reproduces |
| Rejection posts nothing | `beneficials.ts:130-163; field-work.ts:1388` | source-verified | Reproduces |
| Persisted lot charged | `beneficials.ts:144-156,187,194; field-work.ts:1359; registry.ts:339` | source-verified | Not reachable (BEN-02) |
| Advertised release id returned | `field-work.ts:1346-1347 vs 1373-1386` | source-verified | Not reproduced (BEN-09) |

## Analysis

Cost on the canonical 40-acre opening field is 40 acres × 2,600¢/acre = 104,000¢ (committed parcel row at `catalog/data/parcels.json:8-16`). The engine supports a `beneficial:<id>` lot, but no tool argument and no catalog product expose it; only the cash-only path is agent-reachable. This is a capability gap, not a money mint: every rejection returns the input state unchanged.

## Findings carried by this stage

BEN-01, BEN-02, BEN-09, BEN-10
