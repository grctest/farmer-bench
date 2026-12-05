# Stage 3 — Acceptance

Functions: `rotationAcceptance`, `yearsSinceHistoryCrop` (per field and zone);
question: which live planting path consumes the verdict as a gate?

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `rotationAcceptance({history,cropId,currentYearIndex,intervalYears?,policy?})` (`field-history.ts:138-199`); intervals from `ROTATION_INTERVAL_YEARS` (`crop-quality.ts:1643-1659`: potato/sugar_beet/dry_bean/alfalfa 3, canola/sunflower/pumpkin 2, corn/soy/wheat… 1) | pure engine helper; no tool publishes the verdict directly | computes `yearsSince`, `consecutiveYears`, reasons; `penaltyFactor` floor 0.7 (interval shortfall ≤0.12 + consecutive ≤0.15) | — | reads persisted history only | not published pre-plant (Stage 1) | penalty consumed via quality (Stage 5), not cash | `engine/field-history.ts#rotationAcceptance`, `#yearsSinceHistoryCrop:100-116` | SV — helper sound |
| Effective | default policy: `accepted:true` always; `accepted:false/code ROTATION_REJECTED` only when `policy==='strict'` **and** reasons non-empty (`field-history.ts:182-198`). Lat intent matches: "never refuses a planting — allowed by agent free will" (`lat.md/land-water.md:55`, historical/design) | — | whole-field planting: refuses **only** if caller passes strict (`strictPolicyFromInput`, `registry-work-orders.ts:125-141`; gate `registry-work-order-planting.ts:1285-1312` → `ROTATION_REJECTED` + `enablingTool:'plant_field'`) | zone planting `plantZone` (`crop-zones.ts:453-556`) contains **no** acceptance call at all; `rotationPenaltyForZone:1222-1241` is a definition with no live planting caller (grep: definition only in src) | history cannot be caller-forged: rows written by completion paths (Stage 1) | strict rejection is specific + non-destructive (state returned unchanged) | advisory default ⇒ tight rotation proceeds, priced only via quality | SV — **partial, R-01 High** |
| Reachable | an agent that never volunteers `rotationPolicy:'strict'` never meets the gate; schema parity for that opt-in key depends on generated fallback (tool has no hand schema admitting `rotationPolicy` explicitly — handler reads raw input, validator behaviour not runtime-probed) | — | — | — | — | — | — | SV — partial (same R-01) |

## Trace

Distinguish advisory reasons from a gate: reasons/penaltyFactor are always
computed, but refusal requires (a) whole-field path, (b) caller-opted strict.
The zone path — the persona's multi-field/multi-zone surface — has no gate
whatsoever. `plantingRotationQuality` (the planting-time consumer) has no
live caller (R-06). So "keep every field acceptable every year" is enforced
by nothing by default: the persona's edge reduces to voluntarily pricing
itself via daily quality (Stage 5). That is R-01.

**Stage verdict: Partially functional (R-01).** Runtime not re-probed.
