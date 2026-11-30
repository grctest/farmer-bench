# Verification — metered-export-outage-lien farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs used as the implementation map: `enterprise-economics.md#Final energy settlement guards`, `#Upkeep, insurance, and lending`, `#Diversified enterprises`; `events-markets.md#Events`; `scoring.md`; plus `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. No `plans/`, `deferred/`, tests or `.cache` as authority. Root `README.md`/`CHANGELOG.md` read as dated context.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All five stage traces and M104-01/02/03. |
| committed-artifact | `lat.md/enterprise-economics.md` guard description; catalog event probabilities. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Not applicable (no prior folder). |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model, or fixed-seed season run.

## Direct source chains (not runtime proof)

- **Export meter truth:** `diversified-enterprises.ts:881-883` credits Night site-generation export via `creditPowerExportMeter`; `power-system.ts#powerExportQuoteCents:441-461` reads `exportMeterKwh` and catalog tariff; `settlePowerExport:464-554` refuses `!powerAvailable` with `GRID_DOWN`, rejects a second same-year settlement via `exportCreditSequence` (`:503-521`), and posts `debit cash / credit other_income` once (`:532-544`).
- **Outage:** `events.json` `power_outage` (probability 0.2, `duration_ticks:12` = 3 days); `events.ts:751-817` auto-opens an incident and reports a 3-day grid outage (`GRID_OUTAGE_DAYS:78`); `emergency-response.ts` `power_outage` playbook exposes `enablingTool:'respond_to_incident'`.
- **Generator carry:** `automation.ts#runNightAutomations:376` calls `advancePowerNight` at `:640`, invoked by `scheduler/index.ts:1871`; fuel burn/ledger at `power-system.ts:232-281`; `powerAvailable` gates `herd-work`, `farm-security`, `diversified-enterprises` and `scoring`.
- **Lien gate:** `diversification.ts#powerExportLienBlock:75-88` checks `lienSaleGuard` on `'power_export'` plus every converted site id, returning `enablingTool:'release_lien'`; both export tools call it before settlement (`:259`, `:323`). `finance-credit.ts#release_lien:768` / `#pay_off_lien:846` and `lender.ts#recordLienRelease:622-632` enforce payoff→release.
- **Basis:** `scoring.ts#computeNav:757`, `#forcedLiquidationBreakdown:1013`, `automationCapitalCents:220-230` value each automation asset once; `navAssetTotalCents:1022-1045` includes it once.

## Re-check of claimed gaps

| Claim | Current status | Basis | Evidence |
|---|---|---|---|
| Caller price/quantity on export | **Not a defect** | `ignoredArgs` in both tools; no caller args reach settlement | source-verified |
| Notice-only standby switch | **Not a defect** | real Night carry at `power-system.ts:232-281` | source-verified |
| Verbatim outage cause | **Open as M104-01** | `reportGridOutage:167-195` | source-verified |
| Asset-gated generator usability | **Open (latent) as M104-02** | `generatorUsable:135-140` | source-verified |
| Array-length notice ids | **Open as M104-03** | `finance-credit.ts:741,828` | source-verified |

## Limits

No runtime success is asserted. Source reasoning establishes the export/lien/outage/generator wiring and three localized gaps; it cannot prove a seeded outage occurs in a given run, that an export settles post-release at runtime, or that the strategy is profitable. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `reportGridOutage`, `generatorUsable`, `lienSaleGuard`, `credit_request_seq` notice ids, `settlePowerExport`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
