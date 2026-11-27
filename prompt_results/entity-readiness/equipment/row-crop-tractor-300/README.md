# Row-crop tractor (300 hp) — individual-entity audit

Standalone FarmBench audit of one machine: catalog ID `row_crop_tractor_300`, display name `Row-crop tractor (300 hp)`, tier T3, 300 hp. Work was confined to `/workspace/farmer-bench`; no source, test, catalog, config or `lat.md/` file was modified. No sibling entity folder was touched. No `bun test`, full check chain, or live provider was run; dispatcher probes were **not authorized**, so no runtime success is claimed.

## Verdicts

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the end-to-end loop is source-wired from registry to ledger/invariants, but several advertised gates are dead or cosmetic (see F01–F12) |
| Economic viability | **Not verifiable** — source-only; no fixed-seed 365-day dispatcher run was authorized or performed |

Evidence classes used throughout: **source-verified** (read from current `src/`), **committed-artifact** (committed catalog/documentation values, dated evidence only), **historical** (prior-audit claim, not current status), **runtime-probed** (none in this audit).

## Fixed audit frame (recorded, per prompt §2)

- Seed: not executed; no runtime evidence. Any arithmetic is seed-independent source derivation.
- Ruleset: `standard` (default for `standardSystemNames`/`createStandardSystems`); `realism_v1` differences called out explicitly.
- Opening scenario: canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts:23`), difficulty `standard` cash 10,000,000¢ (`src/farmbench/catalog/data/run-modes/modes.json:7`; `src/farmbench/engine/run-config.ts:354-363`).
- Horizon: 365-day crop year, four phases/day (`src/farmbench/core/calendar.ts` DAY/TICK constants; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`).
- Note: the 16,000,000¢ new unit exceeds standard opening cash and requires `financed: true` (equipment loan max 20,000,000¢, `src/farmbench/catalog/data/finance/finance.json:11-14`); used 8,400,000¢ and lease 360,000¢/month are cash-affordable. This is source arithmetic, not a profitability result.

## Stage documents

Each stage doc carries an evidence matrix and the full trace requested by §3.

1. [Stage 1 — Identity, catalog and acquisition](stage-1-identity-and-acquisition.md)
2. [Stage 2 — Work enabled and compatibility](stage-2-work-enabled-and-compatibility.md)
3. [Stage 3 — Best and worst field conditions](stage-3-field-conditions.md)
4. [Stage 4 — Settings and calibration](stage-4-settings-and-calibration.md)
5. [Stage 5 — Operation, capacity, buffers and refuelling](stage-5-operation-capacity-and-refuelling.md)
6. [Stage 6 — Wear, service and breakdown](stage-6-wear-service-and-breakdown.md)
7. [Stage 7 — Repair and parts](stage-7-repair-and-parts.md)
8. [Stage 8 — Winter lay-up and cold start](stage-8-winter-layup-and-cold-start.md)
9. [Stage 9 — Interaction with the enterprise served](stage-9-enterprise-interaction.md)
10. [Stage 10 — Resale, auction and NAV value](stage-10-resale-auction-and-nav.md)
11. [Stage 11 — Failure modes and recovery](stage-11-failure-modes-and-recovery.md)
12. [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)

## Supporting documents

- [Findings and fixes](findings-and-fixes.md) — ranked C/H/M/L findings with exact fix sites and positive/negative regression scenarios.
- [Verification](verification.md) — what was checked, what was deliberately not run, and claim labels.

## Finding counts

Critical **0**, High **2**, Medium **6**, Low **4** (12 total). Top findings: F01 (leased-sale gate dead), F02 (cold exposure bypasses canonical resale/NAV basis), F03 (planter calibration outcome advisory-only), F04 (switch hours cosmetic), F05 (auto-dispatch power gate absent).
