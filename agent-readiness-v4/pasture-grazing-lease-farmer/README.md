# Pasture and grazing-lease farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 81 (`prompts/81-pasture-grazing-lease-farmer.md`): can an AI agent run a grass-renter strategy — lease pasture by acre/AUM, rotate paddocks on rest/residual rules, watch stocking density and convert grass into herd condition — end-to-end over a 365-day season?

## Scope

- In scope: grazing budget/orientation, per-acre and per-AUM leases, paddock rotation, regrowth/parasite decay/grazing-day bounds, stocking density and overstocking, reserves, cover days, profit (prompt §3); the named §4 symbols in `parcel-transfers.ts`, `grazing.ts`, `housing-grazing.ts`, `livestock-reserves.ts`, `land-water.ts`, `observe.ts`.
- Out of scope: cropland leases, purchased feed, breeding and marketing except where a grazing decision changes them.

## Method

1. Read `prompts/81-pasture-grazing-lease-farmer.md` in full; read `agent-readiness-v3/pasture-grazing-lease-farmer/` README + findings + all seven stage docs. v1/v2 have no scenario folder; cross-persona items (IG-1, IG-8, pure-tenant F2) were consulted only for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation); the "lease rent formulas" claim was re-verified.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the minified fallback schema JSON and the reference baseline.
3. Light fixed-seed probe (`./node_modules/.bin/bun`) confirmed `lease_pasture` per-AUM materializes a pasture field (`F-002`) with AUM basis and two installments. Other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.

## Fresh bottom line

The grazing-lease half is **repaired**; the paddock/grazing-physics half is **still largely unwired**. Confirmed **FIXED since v3**: PG-1 (a per-acre/per-AUM `lease_pasture` now binds or materializes a pasture field and parcel and records AUM basis — probe-confirmed) and PG-4 (grazed cover-crop intake now credits `feedReserveValueCents`, not just kilograms). PG-11 was already expressible. Profit context improved (floor enforced, 2/3 seeds profitable).

Genuinely **still-open / partial**: PG-2 (no paddock-creation tool or seeded paddocks, so `check_rotation`/`graze_paddock` remain unreachable), PG-3 (grazed intake is not credited to the grazing herd on the housing path), PG-5 (no grazing budget in observation), PG-6 (`grazingDaysAvailable` and `reserveCoverageDays` still dead; stale "believed-unused" note), PG-7 (standing grass still cannot sustain a herd), PG-8 (stocking wired but unobservable and lease-disconnected), PG-9 (grazing manure pure/unposted), PG-12 (failed-fence gating not agent-stageable), PG-10 partial (seed 1 still −478,835c). No REGRESSED defects. Verdict: you can now rent and pay for grass; you still cannot observe or reliably convert it into herd condition through the paddock seam.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PG-1 | High | FIXED (residual) | `lease_pasture` materializes a pasture field/parcel and records AUM basis. |
| PG-2 | High | still-open | No `create_paddock` tool or seeded paddocks; rotation tools unreachable. |
| PG-3 | High | still-open | Paddock grazing returns `intakeKg` but never credits the herd reserve. |
| PG-4 | High | FIXED | Grazed cover crop now credits `feedReserveValueCents` (not half-valued). |
| PG-5 | High | still-open | No grazing budget/rest/density/grazing-days view in observation. |
| PG-6 | Medium | PARTIAL | `reserveQualityReport` now wired; `grazingDaysAvailable`/`reserveCoverageDays` still dead. |
| PG-7 | Medium | still-open | Standing grass alone still cannot sustain a herd at recommended stocking. |
| PG-8 | Medium | still-open | Stocking wired but unobservable; sustainable AU/ha still private. |
| PG-9 | Medium | still-open | Grazing-manure economics still pure/unposted. |
| PG-10 | High | PARTIAL | Floor enforced, 2/3 profitable; seed 1 negative. |
| PG-11 | Low | FIXED | Grazing-lease arguments expressible in fallback schema. |
| PG-12 | Low | still-open | Failed-fence gating real but not surfaced with a recovery tool. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Forage demand vs leased grazing days; grass budget |
| [stage-2-leasing.md](stage-2-leasing.md) | Per-acre/per-AUM terms and payment schedules |
| [stage-3-rotation.md](stage-3-rotation.md) | Paddock checks, rest days, residuals, enforcement |
| [stage-4-growth.md](stage-4-growth.md) | Regrowth, parasite decay, grazing-day bounds |
| [stage-5-stocking.md](stage-5-stocking.md) | AU/ha density, overstocking condition/mortality |
| [stage-6-reserves.md](stage-6-reserves.md) | Grazed feed into reserves, cover days, condition |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed profit of disciplined leased grazing |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — the strategy's core mechanic is unreachable or misvalued.
- **Medium** — works mechanically but is unobservable, dead or value-destroying.
- **Low** — robustness, schema/observability nicety.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
