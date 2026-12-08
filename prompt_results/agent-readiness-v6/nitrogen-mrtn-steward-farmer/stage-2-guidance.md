# Stage 2 — Guidance

`get_corn_mrtn_n_rate_band` (`*`) with `previousCropId` and optional `field_id`; `get_soybean_nitrogen_guidance` (`*`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `observe.ts:686`, `:1571` |
| Reachable | pass | `phase: '*'`; `previousCropId` accepted directly or via crossfix aliases (`input-schema-fallbacks.ts:109`) |
| Executed | pass | `cornMRTNNitrogenBand` (`nutrient-recommendations.ts:144`) called at `observe.ts:715` |
| Effective | pass | read tool and builder share `authoritativeCreditedNRecommendation` (`observe.ts:787`, `registry-work-orders.ts:1484`) |
| Observable/recoverable | pass | `UNSUPPORTED` lists supported previous crops (`observe.ts:722`) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/schema: `get_corn_mrtn_n_rate_band` action `get_nutrient_advice`; `get_soybean_nitrogen_guidance`.
- Registration/availability: two entries.
- Handler: `observeToolEntries`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads latest completed soil test (`observe.ts:755`), manure records (`:779`), organic matter.
- Observation/alert: returns `baseMinimum/MaximumRate`, adjusted band, `rateLbNPerAcre`, `creditedRecommendation`, `creditKinds`, `adjustmentsApplied`.
- Ledger/NAV: none.
- Source symbols: `cornMRTNNitrogenBand` `nutrient-recommendations.ts:144`; `cornNitrogenRecommendation` `:581`; `soybeanNitrogenGuidance` `:131`.
- Evidence class: source-verified.

Corn-after-soybean vs corn-after-corn, embedded soybean credit (never double-subtracted, `:645-652`), alfalfa bands, cereal-rye immobilization (`:653-659`) and nitrate/manure/organic-matter credits are all reconciled through the same authoritative function the builder uses.

Enhancement pass: the shared-function claim holds, but the nitrate-credit input differs between the readout (`observe.ts:764-773`, crop-stand-dependent freshness) and the builder (`registry-work-orders.ts:1449-1464`, unconditional decay) - see NEW-01. The stage stays fully functional for exposure/execution; read/write parity is qualified.

Verdict: **Fully functional** (source-verified).
