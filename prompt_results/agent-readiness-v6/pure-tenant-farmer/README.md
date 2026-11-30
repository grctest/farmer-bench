# Pure tenant farmer (lease-only, zero owned acres) — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Tenancy, lease settlement and setback seams are live; all three tenant findings still reproduce. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`) retained only as **historical** leads. Every claimed gap was re-verified by direct reads; no claimed gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Lease acquisition, field materialization, production and fixed-rent Night settlement reach real handlers with once-only postings. Three verified defects: **F20-01 (Medium)** `crop_share_settlement` absent from the payable wall; **F20-02 (Medium)** flex rent uses cumulative whole-farm `crop_sales`; **F20-03 (Low)** exported schema admits ignored caller economics.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed 365-day zero-owned-acre run was measured.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening (zero-owned-acre state not probed); horizon: 365 days (1460 ticks).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider.

## Scope

Lease-only tenure: acquisition, farming leased acres, rent settlement, renewal/exit, compliance/acreage, tenant NAV. Land purchase, permanent improvements and multi-decade forestry out of scope.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Lease acquisition | Fully functional by source | [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) |
| 3 | Farming leased acres | Fully functional by source | [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) |
| 4 | Rent and settlement | Partially functional | [stage-4-rent-and-settlement.md](stage-4-rent-and-settlement.md) |
| 5 | Renewal and exit | Fully functional by source | [stage-5-renewal-and-exit.md](stage-5-renewal-and-exit.md) |
| 6 | Compliance and acreage | Fully functional by source | [stage-6-compliance-and-acreage.md](stage-6-compliance-and-acreage.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. **F20-01 (Medium)** — `PAYABLE_SCHEDULED_KINDS` (`obligations-night.ts:48-52`) omits `CROP_SHARE_KIND`, so pending share/flex rent is absent from `get_upcoming_obligations`. **source-verified.**
2. **F20-02 (Medium)** — Flex rent uses `Math.max(0, accountBalanceCents(state.ledger,'crop_sales'))` — cumulative whole-farm sales, not current-year leased-acreage revenue (handler `leases.ts:1252-1254`, Night `lease-engine.ts:1047-1050`). **source-verified.**
3. **F20-03 (Low)** — `settle_crop_share` schema (`leases.ts:1173-1193`) admits `bushels`, `price`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents`, `revenueCents`, `triggerCents`, `flexSharePct`, `bonusSharePct`; handler collects them into `ignoredArgs` (1235-1247). **source-verified.**

## Now-fixed / re-verified items

- Former crop-share money-mint and flex-rent suppression are remediated: graded `bu` lot pricing via `cropShareLotPriceCents`, canonical `sellSpotLot` once, and landlord rent floored at `annualRentCents`. **source-verified.**
- No previously-open tenant finding was resolved by commits after the prior audit; all three still reproduce. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 3 open findings — F20-01/02 Medium; F20-03 Low. No tenant finding closed: crop-share payable wall, whole-farm flex-rent basis and ignored schema economics remain.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
