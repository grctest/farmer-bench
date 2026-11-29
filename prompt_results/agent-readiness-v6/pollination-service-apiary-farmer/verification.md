# Verification — pollination-service apiary farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs used as implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `livestock.md#Apiary`, `#Shared apiary gates`, `#Pollination booking-fee fallback`, `plan-prompts.md#Animal entities`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F100-02/03, and the resolved-status re-checks. |
| committed-artifact | `lat.md/remediation-state.md` wave-1 note; CHANGELOG. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only; every status re-derived. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model, or fixed-seed season run.

## Direct source chain establishing the F100-01 resolution

1. `registry-apiary-contracts.ts:432` stamps `direction:'rent-out'` on contracts created from offers built from the farm's own colonies.
2. `bees.ts:1537-1558` computes `settlementKind` and, for `direction === 'rent-out'`, adds `settlementCents` to `pollinationRevenueCents` (else to `pollinationCostCents`).
3. `bees.ts:1613-1630` posts `debit cash / credit custom_work` when revenue > 0; cost path unchanged at `:1632-1650`.
4. `bees.ts:1737-1743` sets `finance.cashCents = accountBalanceCents(ledger, 'cash')`, so the debit increases farm cash.
5. Therefore the prior "cash falls when renting out own colonies" defect is gone in current source. This is a source-level resolution; it does **not** prove a dispatcher path succeeds at runtime.

## Re-check of prior findings

| Prior item | Current status | Basis | Evidence |
|---|---|---|---|
| F100-01 revenue direction | **RESOLVED** | `bees.ts:1553-1557`, `:1613-1630`, `:1737-1743` | source-verified |
| No-delivery booking fee | **Resolved** | `settlementKind:'booking'` at `bees.ts:1537-1599` | source-verified |
| Cancel unreachable | **Open as F100-02** | `apiary.ts:17-24` routing set | source-verified |
| Description drift | **Open as F100-03** | `apiary.ts:44-46` | source-verified |

## Limits

No runtime success is asserted. Source reasoning establishes the revenue-direction fix and the router/description gaps; it cannot prove an accept/settle path succeeds at runtime, that a fee is collected, or that the strategy is profitable. **Economic verdict: Not verifiable.**
