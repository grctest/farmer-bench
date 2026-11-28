# Stage 5: Control installation

## Auditor stance

Seed `farmbench-audit-049-deer`, ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Functional with advisory payback and a schema gap (WLD-deer-09 High OPEN, WLD-deer-05 Medium PARTIALLY FIXED, WLD-deer-04 Medium OPEN).** Evidence: source-verified; fix evidence committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Control catalogue | `WILDLIFE_CONTROLS` (`wildlife.ts:89-126`); `wildlifeControlCatalogue` (`:166-184`) | source-verified | deer_fence/repellent targets include `deer`; costs/efficacy/persistence/habituation published |
| Cost charge | `installWildlifeControl` (`wildlife.ts:593-596`, `619-651`) | source-verified | `field.acres × costCentsPerAcre`, min 1c, posted once via `postLedgerEntry`, cash from `accountBalanceCents` |
| Cap and duplicates | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`); checks at `:584-592` | source-verified | active-only filter; `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` before ledger |
| Habituation/duration | `controlEfficacy` (`wildlife.ts:262-281`) | source-verified | decays per day, 0 after `persistenceDays` |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:357-376`) | source-verified | genuinely reduces deer damage in `wildlifeFieldFactor` |
| Payback flag | `WildlifeInstallOptions` (`:562-565`); handler (`:607-609`); dispatcher (`tools/registry/wildlife.ts:122`) | source-verified + committed-artifact | opt-in only; dispatcher now forwards it (commit `d65e9624`) |
| Schema admission | `tools/input-schema-fallbacks.json` | source-verified | `enforcePayback` not admitted (WLD-deer-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `install_wildlife_control` registered once (`tools/registry/wildlife.ts:101-139`), phase M/A/E, provider-visible; description documents `enforcePayback` but schema omits it. |
| Reachable | Valid field + control id + cash are the only preconditions; no certification or enabling tool is required beyond registration. |
| Executed | Dispatcher validation → handler → `installWildlifeControl`: field/product/cap/duplicate/funds checks precede any ledger write (`wildlife.ts:577-609`); on success the control record gets a unique `WC-` id (`:610-618`). |
| Effective | Persisted control changes `wildlifeDamageRemainingForSpecies` and therefore field damage; ledger posts `crop_protection` debit / `cash` credit once (`:619-631`). |
| Observable/recoverable | Result data includes cost, targets, threshold, per-acre loss/benefit, `economicPayback` and `economicPaybackAdvisoryOnly` (`:652-660`); rejection codes are specific and non-destructive. |
| Settled/durable | Cash is recomputed from the posted ledger; controls are stored on `field.wildlife` (`field-state.ts:223,361`). No runtime tick probe. |
| Repeatable/economical | Efficacy decays deterministically by day; cap counts only active controls, so a second season can install again after expiry. No fixed-seed run executed. |

## Stage-specific trace

A 40-acre `deer_fence` install charges `40 × 5200 = 208,000c` and stores one control with `installedDay/yearIndex`. Its efficacy is 0.78 on day 0 and stays 0.78 for 365 days (habituation 0). `repellent` costs `40 × 900 = 36,000c`, starts at 0.38 and decays by 0.009/day, reaching 0 at day ~43 (past its 30-day persistence, which forces 0 at `:274`). The tool reports **per-acre** net benefit (`wildlife.ts:341-342,654-657`) while cash cost is acre-scaled — WLD-deer-04.

## Stage findings and fixes

WLD-deer-09 (High), WLD-deer-05 (Medium, partially fixed), WLD-deer-04 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an above-threshold `deer_fence` install posts 208,000c once, returns `economicPayback: true`, and reduces peak damage by ~78%.
- Negative: a duplicate active `deer_fence`, a 5th active control, or insufficient cash returns a specific code with unchanged cash and ledger; an enforced below-threshold install returns `BELOW_ECONOMIC_THRESHOLD` after the schema fix.
- Probe status: **not run**.
