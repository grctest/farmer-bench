# Findings and fixes — diversified ancillary income farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F18-01 — Medium — With insufficient cash, `retire_enterprise target=energy` clears all `energySites` (`diver

**Finding (source-verified).** With insufficient cash, `retire_enterprise target=energy` clears all `energySites` (`diversification.ts:734-737`) so `diversifiedDecommissionLiabilityCents(state)` becomes zero, while `accounts_payable` still holds the unpaid decommission balance. Result reports `unpaidDecommissionCents` (745) but no state field or NAV bucket carries the residual obligation after site removal.

**Fix.** Keep the unpaid liability as a recorded state field until the payable is cleared, or derive the readout from `accountBalanceCents(state.ledger,'accounts_payable')`; include it in terminal NAV.

**Positive regression scenario (proposed).** Pay the full payable at retirement; assert both state readout and ledger payable reach zero.

**Negative regression scenario (proposed).** Retire with zero cash; assert residual decommission liability remains observable and in NAV instead of disappearing with the site.

### F18-02 — Medium — `settleBiogasRevenue` credits `other_income` for the digestate coproduct's book value with

**Finding (source-verified).** `settleBiogasRevenue` credits `other_income` for the digestate coproduct's book value without a matching cost-of-production charge (`diversified-enterprises.ts:1035-1051`), so annual settlement raises income and inventory value without cash. The DIGESTATE lot is real and later consumed by `applyDigestate`, but income is recognized at settlement rather than at use.

**Fix.** Book digestate value only when the produced lot is consumed (`applyDigestate`), or add a matching production-cost debit at settlement so net income reflects a real cost and cash basis.

**Positive regression scenario (proposed).** Settle biogas, consume the digestate lot, assert net income ties to cash plus realized coproduct use.

**Negative regression scenario (proposed).** Settle with no herd/digestate use; assert no inventory or `other_income` value appears from the coproduct alone.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Changed files: `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/diversification.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
