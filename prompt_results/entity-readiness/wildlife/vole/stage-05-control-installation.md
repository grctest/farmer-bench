# Stage 5 — Control installation (vole)

Scope: verify that `rodent_control` is charged, capped, decays, enforces payback by default, and genuinely suppresses vole in the live damage math. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalogue | `WILDLIFE_CONTROLS` (`:117-125`), `wildlifeControlCatalogue` (`:162-184`) | source-verified | target `vole`, cost 1,400c/ac, eff 0.62, 60 d, habituation 0.002 |
| Cost charge | `installWildlifeControl` (`:618-621,645-657`) | source-verified | `max(1, round(acres × cost))`, one ledger entry, cash from ledger |
| Cap / duplicates | 4 (`:132`), guards `:609-617` | source-verified | `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` before any ledger write |
| Habituation / duration | `controlEfficacy` (`:261-281`) | source-verified | 3-dp daily decay, 0 after 60 days |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:398-417`) | source-verified | reduces the same vole damage term |
| Payback default | `tools/registry/wildlife.ts:125-131` + `wildlife.ts:633-635` | source-verified | enforced unless `advisoryOnly === true` |
| Economic totals | `wildlife.ts:344-345,381-388,678-693` | source-verified | per-acre and acre-scaled figures both published |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `install_wildlife_control`, M/A/E, schema `schemaWithExtraArgs(...,{advisoryOnly:{type:'boolean'}})` (`tools/registry/wildlife.ts:111-117`) |
| Registration / availability | single entry at order 91.2; aliases `control_id`/`field_id` via `stringArgAny` |
| Handler | `tools/registry/wildlife.ts:118-145` |
| Engine mutation | guards field → product → duplicate → cap → funds → payback → ledger → control record (`:602-657`) |
| Scheduler/Night caller | none; efficacy recomputed from clock on each damage pass |
| Persisted state / invariants | `field.wildlife.controls` with unique `WC-` id (`:636-664`); cash reconciled from ledger |
| Observation / alert | result carries cost, targets, thresholds, totals, payback flags (`:678-693`) |
| Ledger/NAV settlement | `crop_protection` debit / `cash` credit posted once |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific trace

A 40-acre install charges `40 × 1,400 = 56,000c` and reports `preventableLossCents`/`netBenefitCents` scaled to 40 acres (WLD-vole-04 resolved). Duplicate installs are refused only while efficacy > 0, so a 60-day-expired control can be reinstalled. Below-threshold purchases now fail closed by default, so the prior "advisory only / schema blocked" findings do not reproduce.

## Findings

None open at this stage. Resolved: WLD-vole-04, WLD-vole-05, WLD-vole-09. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: default install at above-threshold pressure posts 56,000c once, returns payback true, lowers peak damage ~62%.
- Negative: duplicate / 5th-control / insufficient-cash / enforced below-threshold leaves cash and ledger unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
