# Stage 3 — Coverage-scoped benefit (prepaid information feeds)

**Verdict: Partially functional** [source-verified]. `adviceSubscriptionMultiplier` grants fidelity only to subscriptions that both cover the resolved source id and match the source kind; an uncovered source keeps fidelity 1 and its published error band. The defect is observational: the info slice publishes a combined product over *all* active subscriptions as `noiseMultiplier`, which is not the fidelity any single read receives (PS-06).

Persona record: seed `3`, ruleset `standard`, opening `standard`, horizon 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `adviceSubscriptionMultiplier`, `subscriptionNoiseMultiplier`, `scoutingSubscriptionMultiplier` exported from `info-subscriptions.ts`; consumed by `get_advice`, `get_subscriptions`, `scout_field_visit`, `run_strip_trial` and `buildObservation`. |
| Reachable | pass | Fidelity helpers read only persisted `info.subscriptionRecords` + the current `InfoDate`; no hidden state or caller-forged multiplier path. |
| Executed | pass | `get_advice` :551-556 passes `source.kind` **and** `source.id` to `adviceSubscriptionMultiplier`; the result enters `fidelityMultiplier` (:560-569) and the actual `adviceObservation` noise (:581-603). |
| Effective | pass | `adviceObservation` pulls the value toward published bias with noise scaled by `fidelity * (1 - accuracy)` and publishes a coarse 0.25-bucket band from published parameters only, floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (`info-network.ts#adviceObservation` :429-468). No hidden truth or realized noise draw is published. |
| Observable and recoverable | partial | `get_subscriptions` honestly labels its headline `noiseMultiplierNote: 'combined catalog multiplier (not per-source)'` and adds `sourceNoiseMultipliers` per source (:604-619). `buildObservation` publishes a bare `noiseMultiplier` from the same unfiltered helper with no such note (`observe.ts:4138-4141`) — PS-06. |
| Settled and durable | pass | Fidelity affects only the published advisory read; `ADVISORY_PROJECTION_BASIS` sets `settlementInput: false` for the info slice (`observe.ts:4124`, `lat.md/tools.md#Observations`). No sale outlet consumes subscription fidelity as a price multiplier. |
| Repeatable and economical | pass (technical) | Multipliers are recomputed from persisted active records each read, so expiry removes the benefit without a state write; economics not runtime-probed. |

## Trace

| Seam | Detail |
|---|---|
| Public tool / action + exact schema | `get_advice` (closed schema, `info-advice.ts:247-271`), `get_subscriptions` and `scout_field_visit` (generated closed schemas). |
| Registration / availability predicate | `infoAdviceToolEntries` order 54; `infoEconomyToolEntries` orders 80.5/81; domain `observe`, phase `*`, no predicate. |
| Handler | `info-advice.ts#get_advice` :274; `info-economy.ts#get_subscriptions` :584; `#scout_field_visit` :626; `#run_strip_trial` :864. |
| Engine mutation | Read-only fidelity helpers. `adviceSubscriptionMultiplier` (:256-296) → `coveredNoiseMultiplier` (:233-249); both use `activeSubscriptions` (:127-140) and clamp to `max(0.15, min(1, product))`. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | `ActiveSubscription.coveredSourceIds`, `noiseMultiplier`, `kind`; pinned to catalog by `assertSubscriptions` (:328-339). |
| Observation / alert | `observe.ts#buildObservation` info view (`subscriptionIds`, `coveredSourceIds`, `noiseMultiplier`, `availableSubscriptions`, `adviceSources`); `get_advice` returns `observationFidelity`, `errorBandBeforeSensor`/`errorBandAfterSensor` for price reads (:773-787). |
| Ledger / NAV settlement | None; advisory projection only. |
| Exact source symbols | `info-subscriptions.ts#adviceSubscriptionMultiplier`, `#coveredNoiseMultiplier`, `#subscriptionNoiseMultiplier`, `#scoutingSubscriptionMultiplier`; `info-network.ts#adviceObservation`, `#MIN_ADVICE_ERROR_BAND_MULTIPLIER`, `#adviceQualityMultiplier`; `info-advice.ts#get_advice`; `observe.ts#buildObservation`, `#ADVISORY_PROJECTION_BASIS`. |
| Evidence class | source-verified. |

## Coverage matrix (source-verified)

| Source id (kind) | Covering feed | `adviceSubscriptionMultiplier` result | Uncovered behaviour |
|---|---|---|---|
| `market_analyst` (analyst) | `market_news` (market) | 0.65 | No subscription → 1 |
| `paid_weather_service` (weather_service) | `weather_premium` (weather) | 0.60 | Weather station hardware is a separate multiplier |
| `crop_consultant` (agronomist) | `agronomy_service` (agronomy) | 0.65 | `neighbour_coffee`/`extension_bulletin` keep 1 (different ids) |
| `farm_lender` (lender) | `advisory_desk` (advisory) | 0.55 | No subscription → 1 |
| `equipment_dealer` (dealer) | `advisory_desk` (advisory) | 0.55 | No subscription → 1 |
| `herd_veterinarian` (veterinarian) | none | always 1 | No feed covers the vet |

The early return in `adviceSubscriptionMultiplier` (:262-268) makes an unmatched source id keep fidelity 1; `coveredNoiseMultiplier` requires both the source id and the mapped kind, so a feed cannot leak fidelity to an unrelated source of the same kind. Stacking is floored at 0.15 (`info-subscriptions.ts:248`, `info-advice.ts:560-569`), so no read reveals hidden truth.

`scoutingSubscriptionMultiplier` (:211-226) is focus-scoped rather than source-scoped (agronomy for nutrient/pest/weed/stand, weather for moisture) and is combined with sensor noise in `scout_field_visit` (:689-697) and `run_strip_trial` (:980-991); this is an intentional, documented second use, not the advice-source gate.

## Guard paths (source-verified)

- Unknown source id → `UNKNOWN_ID` with the published source list, no fee or write (`info-advice.ts:438-445`).
- No active covering subscription → multiplier 1; the source keeps its published `accuracy`/`bias` and coarse band.
- Fidelity floor: `max(0.15, ...)` at both `coveredNoiseMultiplier` and `get_advice`, so `value ± errorBand` cannot algebraically recover hidden truth.
- Caller cannot set `noiseMultiplier` on purchase; no price/sale outlet consumes the advisory multiplier.

## Findings

- **PS-06 (Medium)** — `buildObservation` publishes the unfiltered combined product as `noiseMultiplier`, not the coverage-scoped per-read fidelity. See [findings-and-fixes.md](findings-and-fixes.md#ps-06).
