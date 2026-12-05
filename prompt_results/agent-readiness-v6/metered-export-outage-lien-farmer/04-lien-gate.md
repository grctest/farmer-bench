# 104 Stage 4 — Lien gate

Question: with the export asset pledged, does `lienSaleGuard` block settlement on both the canonical tool and the alias, returning the release enabling tool?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | Both export names registered (orders 132.4/132.5, `diversification.ts:299-322`), shared handler `settlePowerExportTool` (:100-145) | Pass |
| Reachable | Pledge writer: `pledge_collateral` order 21.8 (`finance-credit.ts:744-858`) requires real collateral via `resolveCollateralValueCents` (`lender.ts:709-743` — machine/structure/receipted lot only); `recordCollateralPledge` idempotent (`lender.ts:640-651`) | Pass |
| Executed | `powerExportLienBlock` (`diversification.ts:83-96`) checks `lienSaleGuard` on `'power_export'` **and every energy-site id**, called before settlement in the shared handler (:110,119-125) — alias and canonical identical | Pass |
| Effective | Blocked ⇒ `SALE_REQUIRES_LIEN_RELEASE`, state returned unchanged, `enablingTool:'release_lien'`, quote+ignoredArgs still reported (:119-125). Guard authority `lienSaleGuard` (`lender.ts:815-825`) → `pay_off_lien` enabling tool, upgraded to release path by the tool layer | Pass |
| Observable | Reason string from guard check (:93); `release_lien` handler itself returns `PAYOFF_REQUIRED`+`pay_off_lien` when unpaid (`finance-credit.ts:889-899`) — two-step recovery is disclosed | Pass |
| Settled/durable | No posting on block (handler returns input state); ledger untouched | Pass |
| Repeatable | After payoff+release (stage 5) the same call settles; guard re-reads persisted applications each call | Pass (runtime not probed) |

Enabling-tool nuance: the export block returns `release_lien` directly (prompt-specified), while `lienSaleGuard` alone returns `pay_off_lien`; `release_lien` then names `pay_off_lien`. Recovery path is two hops but fully disclosed — not a finding.

**Stage verdict: Fully functional (source-verified). Runtime not re-probed.**
