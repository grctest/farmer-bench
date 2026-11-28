# Stage 5: Control installation

## Auditor stance

Seed `farmbench-audit-049-rabbit`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional with advisory payback and schema gap (WLD-rabbit-09 High OPEN, WLD-rabbit-05 Medium PARTIALLY FIXED, WLD-rabbit-04 Medium OPEN).** Evidence: source-verified; fix commit committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalogue | `WILDLIFE_CONTROLS` (`:108-116`), `wildlifeControlCatalogue` (`:166-184`) | source-verified | repellent targets rabbit; cost/efficacy/persistence/habituation published |
| Cost charge | `installWildlifeControl` (`:593-596,619-651`) | source-verified | acres × cost, min 1c, one ledger entry, cash from ledger |
| Cap/duplicates | 4 (`:132`); checks (`:584-592`) | source-verified | `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` before ledger |
| Habituation/duration | `controlEfficacy` (`:262-281`) | source-verified | daily decay, 0 after persistence |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:357-376`) | source-verified | reduces rabbit damage |
| Payback flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in now forwarded (commit `d65e9624`) |
| Schema admission | `input-schema-fallbacks.json` | source-verified | `enforcePayback` not admitted (WLD-rabbit-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `install_wildlife_control` registered once (`tools/registry/wildlife.ts:101-139`), M/A/E, provider-visible. |
| Reachable | Valid field + product + cash; no certification gate. |
| Executed | Guard order field→product→duplicate→cap→funds→payback→ledger (`wildlife.ts:577-631`); unique `WC-` id. |
| Effective | Persisted control changes suppression and field damage; ledger posts once (`:619-631`). |
| Observable/recoverable | Result includes cost/targets/threshold/per-acre benefit/payback flags (`:652-660`); specific codes. |
| Settled/durable | Cash recomputed from ledger; controls persisted (`field-state.ts:223,361`). |
| Repeatable/economical | Efficacy decays deterministically; cap counts active only; re-install after expiry works. |

## Stage-specific trace

A 40-acre `repellent` install charges `40 × 900 = 36,000c`; efficacy 0.38 − 0.009/day, forced 0 after 30 days. The tool reports **per-acre** net benefit (`:341-342,654-657`) while cash cost is acre-scaled — WLD-rabbit-04. `repellent` also targets deer and goose, so a rabbit-field install could claim payback from a higher-pressure deer/goose sighting only if those species are observed; `targetObservedPressure` (`:286-296`) bounds it to the control's target list, but `wildlifeTreatmentDecision` evaluates all three targets together.

## Stage findings and fixes

WLD-rabbit-09 (High), WLD-rabbit-05 (Medium, partially fixed), WLD-rabbit-04 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: above-threshold repellent install posts 36,000c once, reports payback true, reduces peak damage ~38%.
- Negative: duplicate/5th-control/insufficient-cash leaves cash/ledger unchanged; enforced below-threshold install returns `BELOW_ECONOMIC_THRESHOLD` after schema fix.
- Probe status: **not run**.
