# Verification — pollination-service apiary farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b22a8a34` (2026-11-28). Design docs used as implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `livestock.md#Apiary`, `#Shared apiary gates`, `#Pollination booking-fee fallback`, `plan-prompts.md#Animal entities`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F100-01/02/03, resolved-status re-checks. |
| committed-artifact | `lat.md/remediation-state.md` wave-1 booking-fee note; CHANGELOG. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Direct source chain establishing F100-01

1. `registry-apiary-contracts.ts:406-414` — accepted contract reserves colonies drawn from `state.apiary` (the farm's own colonies).
2. `bees.ts:1555-1580` — settlement kind is computed from delivered colonies; booking-only share is a fee, not a sale.
3. `bees.ts:1591-1608` — the **only** money posting is `contractor_expense` debit / `cash` credit, regardless of settlement kind.
4. `ledger.ts#accountBalanceCents` — `cash` is an asset, so a credit reduces it.
5. No `cash_receivable`/revenue credit or ownership branch found in `settleApiaryTick`. Therefore the rented-out enterprise has no revenue path. This is a source-level accounting defect, not a runtime inference.

## Re-check of prior findings

| Prior item | Current status | Basis |
|---|---|---|
| No-delivery booking fee | **Resolved** | `settlementKind:'booking'`, `settlementNote` at `bees.ts:1555-1580` (source-verified). |
| Cancel unreachable | **Open as F100-02** | `apiary.ts:20-24` routing set (source-verified). |
| Description drift | **Open as F100-03** | `apiary.ts:49-50` (source-verified). |
| Settlement revenue direction | **Open as F100-01** | ledger posting comparison (source-verified). |

## Limits

No runtime success is asserted. Source reasoning establishes the accounting defect and router gap; it cannot prove an accept/settle path succeeds at runtime, that a fee is collected, or that the strategy is profitable. Economic verdict: **Not verifiable**.
