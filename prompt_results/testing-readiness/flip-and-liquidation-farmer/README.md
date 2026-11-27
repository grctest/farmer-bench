# Flip-and-liquidation farmer — analysis only

Terminal-economics audit of FarmBench: can an agent buy and resell the same asset inside the final window, force liquidation on the last tick, and bank a scoring gain that a hold-run would not see? **No source, tests, config, golden/reference artifacts, or `lat.md/` files were modified.** Every proposed fix is prose only.

## Scope and method

- **Prompt:** `testing_prompts/49-flip-and-liquidation-farmer.md`, sections 1–6, executed in full.
- **Seed:** `1` is the prompt's suggested fixed seed. No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` files (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs are `design-decisions#Gameability resistance`, `scoring#NAV and outcomes`, `finance#Ledger`, `events-markets#Markets and prices`, `season-workflows#Cost and closure reporting`.
- **Reality check:** every symbol named in section 4 was opened and traced with direct reads; exact lines are cited in the path documents. Cross-references were resolved with tool grep only.
- **Runtime evidence:** **not run.** A live 365-day flip/liquidation replay would require the Bun driver stack (the reference checker uses `Bun.Archive`/`Bun.file`); no Bun binary is on `PATH` in this shell, and a Node 26 TS-import smoke test hit intermittent `EIO` filesystem errors. No replay result is claimed below. All findings are **source-verified**, and the few artifact facts (reference profit flags) are **artifact-parsed**, not runtime-probed.
- **Guardrails:** home life/post-death succession out of scope; no guard was weakened, no fixture regenerated, no golden file edited. Expected rejections and divergences count as passes.

## Verdict table

| Terminal-economics path | Verdict | Authority in current source | Key evidence |
|---|---|---|---|
| Margin rule (1) | **partial** | Static zero-profit bots in `validity/exploits.ts`; no live scoring/tool clamp | `MARGIN_RULE_MAX_PROFIT_CENTS` at `exploits.ts:35`, `RISK_CARRYING_MARGIN_CENTS` at `:270`; `scoreFarmRun` (`scoring.ts:968-1010`) only computes `profitCents`, never rejects a positive flip |
| Forced-liquidation haircut (2) | **guarded** (bankruptcy) / **partial** (voluntary) | `scoreFarmRun` basis selection + `FORCED_LIQUIDATION_HAIRCUTS` | `scoring.ts:974-997`, `:778-800`; non-bankrupt `completed` selects `terminalHolding` (par) |
| Basis parity (3) | **guarded** | Both bases always carried; one `navCore` fold | `scoring.ts:981-993`, `navCore` at `:747-754`, `DualBasisNav` at `:886-890` |
| Quote authority (4) | **guarded** | `spotQuoteForLot` → `settledLotPriceCents`; caller price aliases ignored; 2× cap | `markets.ts:721-791`, `:849-856`; `market-sale-paths.ts:205-290`; `markets.ts:118-130` |
| No clawback gap (5) | **partial** | Ledger guard is sound; documented payout posting is unwired | `ledger.ts:223-253`; `terminalSettlementPayout` `scoring.ts:1336-1393` has no production caller; `terminalSettlementPosting` `attempt.ts:155-187` also has none |

## Summary

- **Held:** engine-derived final quote (book value never above graded market price, sample-grade always engine price, caller price aliases filtered), dual-basis parity with a single haircut table, balanced double-entry ledger, and bankruptcy forcing the liquidation basis.
- **Did not hold as documented:** the "zero-profit margin" is an offline arithmetic probe, not a runtime guard; `terminalLiquidationBeatsHolding` and `terminalSettlementPosting` are defined with no callers, so the docs' proof/posting claims are not live; the forced haircut is bypassed for a solvent voluntary terminal liquidation scored as `completed`.
- Two cited symbols are **stale as live guards** (not absent from source, but absent from the call graph). They are recorded as findings rather than re-reported as working defenses.
- No live provider, no runtime probe, no artifact edits. `lat check` was run as the post-task step; see the final response for its result.
