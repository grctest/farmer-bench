# Verification — Farm lender (credit relationship) (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-lender-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with working capital, D/NAV and current ratio visible, horizon 365 days (yearIndex 0), credit requested, package filed in days 1-30, covenant checked day 306. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| Seven credit tools provider-visible once | tools/registry/finance-credit.ts | Confirmed | source-verified |
| Named lender in catalog | catalog/data/realism/lenders.json | Stub only — H-1 | source-verified |
| Package status / review window | lender.ts#lenderPackageStatus:99; #lenderReviewWindowOpen:110 | Confirmed | source-verified |
| Seven covenants at day 306 | lender.ts#covenantResults:332; #checkLenderCovenants:798 | Confirmed | source-verified |
| Lien sale gate | lender.ts#lienSaleGuard:663; markets.ts:140 | Confirmed | source-verified |
| Guarantee 150/200 bps | lender.ts#guaranteePricingCents:1032 | Confirmed | source-verified |
| Four standing bands | lender.ts#lenderStandingBand:993 | Confirmed | source-verified |
| Six self-fileable documents | finance-credit.ts:506-563 | Five + accountant artifact — M-2 | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Covenant, package, lien, guarantee and standing mechanics are live and code-driven; the catalog stub has no named provider and full terms depend on a paid accountant artifact.

Credit terms are priced from state; cost of credit vs working-capital value is not proven by a single seed. No fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

L-3: get_credit_status what-if overrides accepted unlabelled — FIXED

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority.
