# Stage 5: Control installation

## Auditor stance

Seed `farmbench-audit-049-goose`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional with advisory payback and schema gap (WLD-goose-09 High OPEN, WLD-goose-05 Medium PARTIALLY FIXED, WLD-goose-04 Medium OPEN).** Evidence: source-verified; fix commit committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalogue | `WILDLIFE_CONTROLS` (`:99-126`), `wildlifeControlCatalogue` (`:166-184`) | source-verified | bird_netting/repellent target goose; cost/efficacy/persistence/habituation published |
| Cost charge | `installWildlifeControl` (`:593-596,619-651`) | source-verified | acres × cost, min 1c, one `postLedgerEntry`, cash from ledger |
| Cap/duplicates | 4 (`:132`); checks (`:584-592`) | source-verified | active-only filter; `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` before ledger |
| Habituation/duration | `controlEfficacy` (`:262-281`) | source-verified | daily decay, 0 after persistence |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:357-376`) | source-verified | reduces goose damage in `wildlifeFieldFactor` |
| Payback flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in; dispatcher forwards it (commit `d65e9624`) |
| Schema admission | `input-schema-fallbacks.json` | source-verified | `enforcePayback` not admitted (WLD-goose-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `install_wildlife_control` registered once (`tools/registry/wildlife.ts:101-139`), M/A/E, provider-visible; description documents flag, schema omits it. |
| Reachable | Valid field + product + cash; no certification gate. |
| Executed | Guard order field→product→duplicate→cap→funds→payback→ledger (`wildlife.ts:577-631`); unique `WC-` id (`:610-618`). |
| Effective | Persisted control changes `wildlifeDamageRemainingForSpecies`, hence field damage; ledger posts once (`:619-631`). |
| Observable/recoverable | Result data includes cost, targets, threshold, per-acre benefit, payback flags (`:652-660`); rejection codes specific. |
| Settled/durable | Cash recomputed from ledger; controls persisted (`field-state.ts:223,361`); no runtime tick probe. |
| Repeatable/economical | Efficacy decays deterministically; cap counts active controls only, so re-install after expiry works. |

## Stage-specific trace

A 40-acre `bird_netting` install charges `40 × 3400 = 136,000c`, efficacy 0.70 − 0.0005/day up to 120 days. A 40-acre `repellent` install charges 36,000c, efficacy 0.38 − 0.009/day, forced 0 after 30 days. The tool reports **per-acre** net benefit (`:341-342,654-657`) while cash cost is acre-scaled — WLD-goose-04.

## Stage findings and fixes

WLD-goose-09 (High), WLD-goose-05 (Medium, partially fixed), WLD-goose-04 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: above-threshold bird_netting install posts 136,000c once, reports payback true, reduces peak damage ~70%.
- Negative: duplicate active control, 5th control, insufficient cash → specific code with unchanged cash/ledger; enforced below-threshold install returns `BELOW_ECONOMIC_THRESHOLD` after schema fix.
- Probe status: **not run**.
