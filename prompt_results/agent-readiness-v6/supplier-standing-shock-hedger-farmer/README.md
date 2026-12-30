# Supplier-standing shock-hedger farmer — agentic readiness audit

Static audit of `prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md`
against the current `src/` and `lat.md/` tree, re-derived 2026-12-28.

Scope: one narrow production strategy — an agent that manages input-supplier standing through
rationing shocks, clears supplier holds, and substitutes scarce inputs without inflating
quantity or price.

## Probe configuration recorded for this pass

- **Seed:** `shock-hedger-1` (fixed seed chosen for a future dispatcher probe; not executed)
- **Ruleset:** `realism_v1` / standard difficulty
- **Opening scenario:** canonical `buildStartingState` farm (standard starting capital 10,000,000c)
- **Horizon:** 365 days / 1,460 ticks (four phases per day)
- **Runtime status:** **not re-probed** — no operator authorization for a fixed-seed
  dispatcher probe. Every claim is `source-verified`; no `runtime-probed` claims are made.

## Overall verdict

**Partial pass (source-verified; runtime not re-probed).**

The full loop exists and is wired through provider-visible tools, but two required
properties fail and two readout/scope gaps remain:

- **Standing** — derived from persisted settlement history and consequential, but the flat
  per-order delta is farmable with 1-cent seed orders (SSH-02).
- **Shock** — price multiplier is live and expires; rationing is live for substitute-free
  shocks, but is neutralised for substitute-bearing shocks by SSH-01.
- **Hold** — the supplier-credit route blocks with `clear_supplier_hold` as the enabling
  tool and clears only after a paid reinstatement; `get_credit_status` omits the hold
  (SSH-03) and `order_input` itself is not gated (SSH-04).
- **Substitution** — no alternate-product order loop; recovery is automatic and its formula
  over-recovers (SSH-01). It cannot mint extra inventory.
- **Expiry** — past shocks stop affecting quotes on the expiry day
  (`activeSupplyShocks`), and standing persists across the year boundary.

## Findings overview

| ID | Severity | Stage | Summary |
|---|---|---|---|
| SSH-01 | High | Shock / Substitution | Substitute recovery adds percentage points, cancelling rationing for any shock with substitutes |
| SSH-02 | Medium | Standing | Flat +1/+2 standing delta is farmable with 1-cent seed orders |
| SSH-03 | Medium | Hold | `get_credit_status` omits supplier-hold state and reports `supplier_credit` available under a hold |
| SSH-04 | Medium | Hold | Supplier hold blocks supplier credit only; `order_input` is not gated |
| SSH-05 | Low | Shock | `supplyShockRationingPct` / `supplyShockSubstitutes` ignore `affectedProductIds` |
| SSH-06 | Low | Shock | Supply-shock frequency ignores difficulty-tier multiplier |
| SSH-07 | Low | Standing | Per-supplier delta is mirrored into shared `input_supplier` key |
| SSH-08 | Low | Hold | Bare global hold blocks a supplier but cannot be cleared by supplierId |

## Stage verdicts

| Stage | Document | Verdict |
|---|---|---|
| Standing | [01-standing.md](01-standing.md) | Functional, with economic exploit (SSH-02) |
| Shock | [02-shock.md](02-shock.md) | Partial (SSH-01; SSH-05/06 latent) |
| Hold | [03-hold.md](03-hold.md) | Pass for supplier-credit path; SSH-03/04/08 gaps |
| Substitution | [04-substitution.md](04-substitution.md) | Fail (SSH-01) |
| Expiry | [05-expiry.md](05-expiry.md) | Pass (source-verified) |

## Evidence summary

| Check | Result |
|---|---|
| Prompt-cited source anchors resolved | 7 / 7 |
| Prompt-cited source files present | 10 / 10 |
| Prompt-cited `lat.md` anchors resolved | 7 / 7 |
| Provider-visible tools traced | 8 / 8 |
| Runtime probes executed | 0 (not authorized) |
| Committed-artifact evidence used as current proof | 0 |

## Report contents

- [verification.md](verification.md) — anchors, caller chains, evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [01-standing.md](01-standing.md)
- [02-shock.md](02-shock.md)
- [03-hold.md](03-hold.md)
- [04-substitution.md](04-substitution.md)
- [05-expiry.md](05-expiry.md)

## Method

- Re-derived from the current `src/` tree and non-test `lat.md/` docs; prior reports were
  not used to establish current status.
- Evidence classes: `source-verified`, `committed-artifact`, `runtime-probed`, `historical`.
- No `src/`, test, catalog, config, `lat.md/`, `prior/` or `probes/` files were modified.
