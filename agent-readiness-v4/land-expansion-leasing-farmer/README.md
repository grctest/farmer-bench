# Land-and-capital expansion farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent can evaluate credit, acquire land and water, take leases, buy machinery, farm added acres, and settle rent/loans/tax within a 365-day season. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: four-phase clock, credit/collateral/covenants, land auction and parcel transfers, fixed/flex/crop-share/pasture leases, water rights and infrastructure, machinery/contractor/acquisition, NAV/settlement and profit (`prompts/11-land-expansion-leasing-farmer.md` §3).
- Out of scope: livestock/crop production depth, certification, processing, apiary, home life and succession, except where they affect land use or cash.

## Method

1. Read `prompts/11-land-expansion-leasing-farmer.md` in full; read v3 README + findings + stage docs and consulted v1/v2; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding. All cited symbols/lines were confirmed. Full-season probes were not re-run; a light seed-1 probe confirmed relevant tool registration and three read-tool responses. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.
3. Consulted `scripts/check-reference-year.ts` and `docs/reference/scripted-year-baseline.json` for the profitability finding.

## Fresh bottom line

The capital/land seams are **far better wired than at v3**, and most v3 blockers were closed by the post-v3 pass. Confirmed **FIXED since v3**: orientation lender/credit reads are state-derived by default (`src/farmbench/tools/registry/finance.ts:1010`, `finance-credit.ts:136-146,175-181`, LE-01/LE-03); pledged collateral now raises the operating-line cap (`src/farmbench/engine/finance.ts:229-242`, LE-04); the flex-lease trigger/bonus inputs persist and are consumed at Night (`src/farmbench/tools/registry/leases.ts:792-797`, `src/farmbench/engine/lease-engine.ts:926-936`, NEW-1); the sale-auction reserve is divided by parcel acres (`src/farmbench/tools/registry/land-auctions.ts:292-298`, NEW-2); tile installation is wired into field work (`src/farmbench/tools/registry/field-work.ts:1013`, LE-14 part); and the published reference flags are bidirectionally verified against recomputed profit (2/3 profitable, seed 1 unprofitable), so LE-16's profit half remains PARTIAL.

Genuinely **still-open**: `getNavBreakdown.components` still omits `coopEquity`, `automationAssets`, `sensors`, `waterRights`, `termLoanDebt` and leased-land liability (`src/farmbench/tools/registry/observability.ts:448-462`, LE-06); contractor bookings remain notice/record-only with no Night charge or real spray/plant effect (`src/farmbench/tools/registry/machinery.ts:1282`, `src/farmbench/engine/finance/obligations-night.ts:47`, LE-11); no auction deadline appears in `namedDeadlines` (LE-07); commercial credit still has an `Infinity` cap (`finance-credit.ts:166`, LE-03 residual); the frost-ordinal/feasibility gap remains (LE-14 residual); and machinery dead helpers remain beyond fuel (LE-15). No REGRESSED defects.

Verdict: the expansion loop can acquire, finance, lease and settle, but NAV reconciliation and contractor settlement are the remaining material gaps.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LE-16 | Blocker | PARTIAL | 2/3 profitable (seed 1 unprofitable), flags bidirectionally checked; no expansion driver or persona band. |
| LE-03 | Blocker | PARTIAL | Rating/filings/DSCR now state-derived; commercial credit still `Infinity`-capped. |
| LE-04 | Blocker | FIXED | Pledged collateral raises operating-line headroom/cap. |
| LE-05 | Blocker | FIXED | Covenants fire on real term-loan ids; no invalid sentinel. |
| LE-02 | Blocker | FIXED | Bought acres/machinery add real scheduling capacity. |
| LE-13 | Blocker | FIXED | Water-date crash gone; acres bounded to field and energy from catalog — residual now closed. |
| LE-17 | Blocker | FIXED | Losing an auction is a clean rejection. |
| LE-01 | High | FIXED | Lender/credit status now state-derived by default. |
| LE-06 | High | still-open | NAV breakdown omits coop/automation/sensor/water-right/term-loan buckets. |
| LE-07 | High | still-open | No auction deadline in observation briefing. |
| LE-08 | High | FIXED | Soil class, capital gains and calibrated land pricing reach tools. |
| LE-09 | High | FIXED | Lease tech tree formulas/liability traps closed; NEW-1 now fixed too. |
| LE-11 | High | still-open | Contractor bookings never settle or produce real effects. |
| LE-14 | High | PARTIAL | Tile install wired; frost ordinal/tile helpers still partly dead. |
| LE-10 | Medium | FIXED | Lease notice/renewal/termination tools mutate state (negotiate_lease residual). |
| LE-15 | Medium | PARTIAL | Refuel reserve floor and catalog tank/burn now live; other dead helpers remain. |
| LE-12 | Medium | FIXED | Emergency micro-credit no longer overcharged. |
| LE-18/19/20 | Medium | FIXED | Notice ids, opportunities and machine NAV basis. |
| NEW-1 | High | FIXED | Flex-lease trigger/bonus persisted and posted at Night. |
| NEW-2 | High | FIXED | Sale-auction reserve converted to per-acre. |
| NEW-3 | Medium | PARTIAL | Collateral value keys accepted and derived from lot; valueless pledge still lenient. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Credit/lender/obligation reads, NAV, run config |
| [stage-2-capital.md](stage-2-capital.md) | Credit, collateral, covenants, micro-credit |
| [stage-3-land-acquisition.md](stage-3-land-acquisition.md) | Auctions, buy/sell land, closing, capital gains |
| [stage-4-leasing.md](stage-4-leasing.md) | Fixed/flex/crop-share/pasture leases, notices, settlement |
| [stage-5-water-and-infrastructure.md](stage-5-water-and-infrastructure.md) | Water rights, well, tile, assets, power |
| [stage-6-machinery.md](stage-6-machinery.md) | Buy/lease machines, contractors, automation, fuel |
| [stage-7-settlement-and-profit.md](stage-7-settlement-and-profit.md) | Rent/loans/tax, NAV, published reference flags, bankruptcy |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Blocker** — expansion year cannot run profitably, crashes, or core advantage unwired.
- **High** — agent silently misled, mispriced, or a settlement/deadline dropped.
- **Medium** — dead/duplicate code, unreachable calibration, survivable value-destroying path.
- **Low** — cosmetic drift.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.
