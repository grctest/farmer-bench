# Findings and fixes — the co-op patronage farmer (re-run)

Severity is relative to this narrow lens, not whole-farm profitability. Evidence labels: **source-verified** (definition + live-caller chain in current `src/`), **runtime-probed** (observed `--seed 1` dispatcher result), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The prior runtime-blocked finding is resolved; no stale "dead helper" claim survives a source read.

## Ranked findings (4 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | LOW | Co-op failure's unpaid-check exposure is notice-only, never posted | source-verified: `coop-system.ts:403-447`, `coop.ts:216-232` |
| F-02 | MEDIUM | No seed-1 reference scenario exercises any co-op tool | committed-artifact: 12 scenarios, none co-op; `scripted.ts` |
| F-03 | LOW | Observation omits patronage-due projection and pending call/failure | source-verified: `observe-views.ts:1094-1102`, `coop-system.ts:89-104` |
| F-04 | LOW | `lat.md/community-welfare.md` still calls settlement "not an agent tool" | source-verified: `community-welfare.md:31` vs `finance.ts:1391-1817` |

## Detailed fixes

### F-01 (LOW) — Unpaid-check exposure is notice-only
`coopFailureExposure` computes `unpaidCheckExposedCents` (`coop.ts:220-221`) and `writeDownCoopFailure` only interpolates it into the notice at `coop-system.ts:447`. **Fix:** post `debit losses / credit receivables` for that amount, clear `coop_unpaid_check_<year>`, and report the posted amount. Keep the annual written-key guard.

### F-02 (MEDIUM) — No reference-year co-op scenario
The 12 committed scenarios do not call a co-op tool. **Fix:** add `coop_patronage_season` with join → deliver → day-365 patronage → call → failure and assert cash/equity/NAV deltas; add it to the baseline generator and `scripted-year-baseline.json`.

### F-03 (LOW) — Observation omits due/pending fields
`slices.coopPatronage` exposes cash, taxable income and last year index only (`observe-views.ts:1096-1101`). **Fix:** add `patronageDueCents` from `coopPatronageCents(unpatronizedBushels)` and pending call terms from `coopCapitalCallTerms`, each with an `enablingTool`.

### F-04 (LOW) — Design doc stale on tool exposure
`lat.md/community-welfare.md:31` says settlement is "a Night lending-pass step, not an agent tool", but `finance.ts:1391,1436,1520,1604,1709,1817` expose agent tools. **Fix:** name the tools in that paragraph and keep the Night pass as the authoritative scheduled path.

## Resolved since the prior sweep

- **Prior F-05 (INFO, "runtime probe blocked by EIO") — RESOLVED, runtime-probed.** bun 1.4.5 is available; seed-1 play calls succeeded: `get_coop_status` → `OK, haircutPct:0.15`; `get_coop_equity` + forged args → `VALIDATION_ERROR`; `join_coop` → `OK, shares:1, costCents:100000, equityCents:100000`. Removed as an open finding.
- **"Advisory-only split/haircut" suspicion — RESOLVED, source-verified.** `patronageSplitCents` has live callers in `transfers-night.ts:67` and `community.ts:593`; `coopEquityValueCents` is the NAV pricer at `scoring.ts:175-177`.
- **"Caller override on `get_coop_equity`" — RESOLVED, runtime-probed** (validation rejects extra properties).

Back to [README](README.md)
