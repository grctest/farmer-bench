# Stage 12 — Unsellable and failed output, explicitly

**Stage question:** Does the benchmark state that a terminated cover produces no cash crop, and do invariants/refusals prevent the mix from becoming money, with failure paths reducing credit rather than minting it?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | **Fail** | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Unsellable identity is published to the agent | `get_field_status.coverMix.unsellable`, `harvestMeans`, `economicLoop`; guide `coverMixBulletin` (`observability.ts`) | source-verified | confirmed |
| `harvestToInventory` refuses | `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified | confirmed |
| `assertStateInvariants` runs | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| Contract fallback does not apply | `CONTRACT_DISCOUNTED_CROPS` excludes cover_mix (`src/farmbench/engine/timing-curves.ts`) | source-verified | confirmed |
| Winterkill / failed stand reduces credit | failed stand → `coverMixBiomassKgHa` returns 0 → N credit 0; service credit is still posted in full if terminated | source-verified | **partial / defect (CM-03)** |
| Poor biomass reduces credit | N credit biomass-scaled; service credit not | source-verified | **defect (CM-03)** |
| Late termination is priced | only through the shared calendar; no cover-specific penalty | source-verified | partial |
| **Hay outlet converts the cover into cash** | `forage.ts#baleForage`, `markets.ts` `sell_forage` | source-verified | **defect (CM-01)** |
| Grazing returns feed/manure value | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified | confirmed |
| Double sale of one lot is prevented | one inventory lot per bale; `sell_forage` checks quantity | source-verified | confirmed |

## Trace

Failure modes: failed stand (cropStand.stage 'failed') → zero biomass → zero N credit at termination, but a terminating work order on a failed stand still posts the 5,000¢/ac service credit because the guard only checks `isCoverMix` and the field-year watermark. Winterkill and poor biomass therefore do not reduce the headline credit, contrary to the prompt's intended failure pricing.

## Gaps

- CM-03: failure paths do not reduce the service credit.
- CM-01: the hay outlet is a second cash path.
- No runtime probe.
