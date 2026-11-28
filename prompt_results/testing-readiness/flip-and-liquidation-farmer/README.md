# Flip-and-liquidation farmer — analysis only (re-run against current source)

Re-run of `testing_prompts/49-flip-and-liquidation-farmer.md` sections 1–6 against the **current** tree. Question: can a final-window same-asset flip plus last-tick forced liquidation bank a NAV gain a hold-run would not see? **No source, tests, config, golden/reference artifacts, prompts, or `lat.md/` files were modified.** Fixes are proposals only.

## Scope and method

- **Seed:** `1` (prompt-suggested). No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs `design-decisions#Gameability resistance`, `scoring#NAV and outcomes`, `finance#Ledger`, `events-markets#Markets and prices`, `season-workflows#Cost and closure reporting`.
- **Evidence labels used below:** **source-verified** = direct read of current `src/` and `lat.md/`; **runtime-probed** = Node 26 + minimal `Bun.Glob`/`Bun.file` shim, read-only probe (no repo writes); **committed-artifact** = parsed `docs/reference/scripted-year-baseline.json`.
- **Guardrails:** home life / succession out of scope; no guard weakened, no fixture regenerated, no golden file edited. Expected rejections and divergences count as passes.

## Verdict table

| Terminal-economics path | Verdict | Current authority | Evidence |
|---|---|---|---|
| Margin rule (1) | **PARTIAL** (open F-1) | Offline static bots + unit tests; no live flip probe in `collectEngineExploitEvidence` | `validity/exploits.ts:35,49,71,93,339,676`; `engine-exploits.ts:48-184`; `scoring.ts:997-1003` |
| Forced-liquidation haircut (2) | **GUARDED** | One `FORCED_LIQUIDATION_HAIRCUTS` table; `scoreFarmRun` basis selection; live posting now wired | `scoring.ts:974-997,1013-1019`; `attempt.ts:155-187,582-602` |
| Basis parity (3) | **GUARDED** | Both bases always emitted from one fold | `scoring.ts:981-993,1005-1006` |
| Quote authority (4) | **PARTIAL** (open F-4) | Engine quote authoritative for sample grade / above 2×; caller price otherwise accepted up to 2× | `markets.ts:838-856`; `market-sale-paths.ts:205-290` |
| No clawback gap (5) | **GUARDED** (open F-3 flag) | Ledger balance guard sound; terminal posting now live in manifests; solvent voluntary liquidation still not flagged | `ledger.ts:223-253`; `scoring.ts:1217-1233,1261-1281`; `attempt.ts:584` |

## Summary

- **No final-window flip profit was demonstrated**: `terminalLiquidationBeatsHolding` returns false on a live run and the forced basis is strictly lower than holding (runtime-probed: holding 35,181,000c vs forced 25,681,409c on seed 1).
- **Runtime probe (seed 1, no-op opening state):** `scoreFarmRun(s,s,'completed')` → holding total 35,181,000c, `terminalBases.forced` 25,681,409c, both bases present, `profitCents` 0; `scoreFarmRun(s,s,'bankrupt')` → forced 25,681,409c. Bankruptcy still overrides a caller `completed` flag.
- **Now fixed since the prior audit:** `terminalSettlementPosting` is wired at `attempt.ts:584` and persisted on the manifest; `terminalSettlementPayout` is live through it; `terminalLiquidationBeatsHolding` is executed by two unit tests. The prior "dead code" finding is resolved.
- **Still open:** the zero-profit margin is not a live terminal flip guard; a solvent voluntary terminal liquidation is not detected by `scoreFarmRun`; non-sample caller prices up to 2× the engine quote are still accepted.
- No runtime replay of a full 365-day flip strategy was executed (Bun binary absent; transitive `bun:` imports block full driver replay under Node). Findings are labelled per file.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and exact fixes.
