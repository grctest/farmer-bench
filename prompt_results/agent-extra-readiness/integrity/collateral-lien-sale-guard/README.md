# Collateral lien sale guard farmer — agent-readiness audit

Lens: pledged assets cannot be sold and covenant remedies change cash rather than only emitting notices. Persona: an AI agent pledging an asset, trying to sell it, then breaching a covenant at a fixed seed.

**Verdict: READY-WITH-GAPS.** The lien guard is a shared state-derived decision consumed by most sale outlets, and a covenant breach posts a real waiver fee and a persisted spread step-up. One outlet is wrong: `sell_product` checks the lien against the product id instead of the sold lot id, so a pledged finished-good or livestock-product lot is not blocked.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Pledge/release state is visible in lender status and applications. |
| 2 | Pledge | [02-pledge.md](02-pledge.md) | Pledge markers are persisted in `programsState.applications`. |
| 3 | Sale probe | [03-sale-probe.md](03-sale-probe.md) | Most outlets block; `sell_product` does not. |
| 4 | Lien guard | [04-lien-guard.md](04-lien-guard.md) | `lienSaleGuard`/`lienSaleStatusForLot` gate handlers. |
| 5 | Covenant check | [05-covenant-check.md](05-covenant-check.md) | Night check from day 306 on live NAV. |
| 6 | Remedy probe | [06-remedy-probe.md](06-remedy-probe.md) | `covenantRemedy` → ledger posting + spread step-up. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Waiver fee hits cash; step-up hits interest. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Lender harnesses committed; no runtime probe here. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
