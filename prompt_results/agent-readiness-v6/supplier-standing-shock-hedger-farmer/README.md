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

**Pass — all SSH-01..SSH-08 findings implemented and regression-tested** (source-verified;
a fixed-seed dispatcher runtime probe was not executed).

The five-stage loop now holds at the source and in targeted regression tests:

- **Standing** — derived from persisted settlement history, now value-scaled so a 1-cent
  order earns no standing (`SSH-02`), and per-supplier activity writes only its own key
  (`SSH-07`).
- **Shock** — `rationedSupplyQuantity` applies the published shortfall share, so
  substitute-bearing shocks still ration (`SSH-01`), SKU-scoped records respect
  `affectedProductIds` (`SSH-05`), and the annual roll follows the difficulty multiplier
  (`SSH-06`).
- **Hold** — the supplier hold blocks supplier credit and now also blocks ordinary
  procurement with `clear_supplier_hold` as the enabling tool (`SSH-04`),
  `get_credit_status` discloses the hold (`SSH-03`), and a bare global hold can be cleared
  by `supplierId` (`SSH-08`).
- **Substitution** — substitute recovery is now a bounded fraction of the real shortfall,
  so it cannot erase rationing or mint extra inventory (`SSH-01`).
- **Expiry** — unchanged: past shocks stop affecting quotes on the expiry day and standing
  persists across the year boundary.

The tables below are preserved as the pre-remediation audit snapshot; see
[findings-and-fixes.md#implementation-status](findings-and-fixes.md#implementation-status)
for the per-finding fix record and evidence.

## Current findings status (post-remediation)

| ID | Severity | Status | Fix summary |
|---|---|---|---|
| SSH-01 | High | Implemented and verified | Substitute recovery is a share of the shortfall |
| SSH-02 | Medium | Implemented and verified | Standing delta scales with settled order value |
| SSH-03 | Medium | Implemented and verified | `get_credit_status` exposes `supplierHold` / enabling tool |
| SSH-04 | Medium | Implemented and verified | `order_input` returns `SUPPLIER_HOLD` until cleared |
| SSH-05 | Low | Implemented and verified | Rationing/substitutes respect `affectedProductIds` |
| SSH-06 | Low | Implemented and verified | Annual shock roll uses `shockFrequencyMultiplierFor` |
| SSH-07 | Low | Implemented and verified | Per-supplier standing writes only its own key |
| SSH-08 | Low | Implemented and verified | `supplierId` clear removes a bare global hold |

## Pre-remediation audit snapshot (2026-12-28, historical)

**Audit verdict at the time (superseded):** partial pass (source-verified; runtime not
re-probed).

This section preserves the original audit findings as historical evidence:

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

## Findings overview (pre-remediation snapshot)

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

## Stage verdicts (pre-remediation snapshot)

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
