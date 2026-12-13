# Stage 4 - Copper assessment and consequence

After read-only `assess_copper_risk`, does a committed `manage_livestock action=minerals` dose of cattle mineral to sheep book toxicity, health/head loss, veterinary cost, individual stamps or group treatment, and the 100-head cap rather than silently refusing?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Read-only risk | `assess_copper_risk` | `assessCopperPoisoning` (clean for non-sheep or copper-free SKU) | none | none | `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `#assessCopperPoisoning` | source-verified |
| Poisoning trigger | `manage_livestock action=minerals` | sheep x `mineral-mix` only; dose curve `severity = min(1, doseMg/COPPER_TOXIC_MG_PER_HEAD)`, deaths, health penalty, vet cost, 28-day withdrawal | - | - | same, `#COPPER_TOXICITY_WITHDRAWAL_DAYS` (28) | source-verified |
| Commit | same | lot consumed, herd supplemented, then `applyCopperPoisoning` | `herd.head`, `healthPct`, `valueCents`, `individuals`, `treatments`, `copperAttributionCapped` | vet fee posted `veterinary`/`cash` | `#applyCopperPoisoning` | source-verified |
| Herd detail | - | group treatment record with withdrawal; `WITHDRAWAL_BLOCKED` from the legacy gate | `treatments` | - | `#applyCopperPoisoning` (no-individuals branch) | source-verified |
| Individual detail | - | up to `COPPER_DOSING_PER_HEAD_CAP` (100) animals stamped `exposed`/`infected` with per-head withdrawal, dead marked; **no group treatment record** | `individuals[]` | - | same (individual branch) | source-verified |
| Capped disclosure | - | `capped`, `attributionCapped`, `attributionDisclosure {capHead, affectedHead, flockHead, groupWithdrawalDays}` | - | - | `#copperAttributionDisclosure` | source-verified |
| Sale-gate disclosure | - | gate publishes `attributionCapped`, `attributionCapHead` | - | - | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |

## Findings

- **F1 (Medium): capped attribution is disclosed but the documented group withdrawal is not applied.** The doc comment on `CopperAttributionDisclosure` says "the whole dosed flock shares one bounded group withdrawal", but the individual branch (`applyCopperPoisoning`, lines 869-885) returns no treatment record and leaves every animal above the 100-head cap without a withdrawal stamp. The gate's `attributionCapped` field is informational only (set in `base`, never branched on). Consequence: a 200-ewe herd dosed with cattle mineral has 100 blocked animals (mixed withdrawal) under individual detail, but the whole herd blocked under herd detail. Fix: append one bounded group treatment (or set a herd-level withdrawal until day) whenever `attributionCapped`, and have the gate treat it as a herd withdrawal for the uncapped head.
- Positive regression: a 200-ewe copper dose blocks all 200 at every outlet under both detail tiers, with `attributionCapped: true`.
- Negative regression: a 50-ewe dose keeps the existing per-head `WITHDRAWAL_ACTIVE` outcome.
