# Flex and crop-share lease farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 80 (`prompts/80-flex-crop-share-farmer.md`): can an AI agent run a lease-terms tactician strategy — fixed/flex/crop-share terms, rent schedules, notices/renewals, share settlement and pasture leases — end-to-end over a 365-day season?

## Scope

- In scope: four-phase/365-day clock, lease terms and math, installments and rent-due settlement, notices/renewals, crop-share splits, per-acre/per-AUM grazing, rent renegotiation, acreage reports, tenant NAV, fixed-seed profit (prompt §3); the named §4 symbols in `lease-engine.ts`, `leases.ts`, `lease-shared.ts`, `parcel-transfers.ts`, `programs.ts`, `scoring.ts`, `observe.ts`.
- Out of scope: land purchase/sale, production depth, marketing, household life and succession except where a lease term changes them.

## Method

1. Read `prompts/80-flex-crop-share-farmer.md` in full; read `agent-readiness-v3/flex-crop-share-farmer/` README + findings + all seven stage docs. v1/v2 have no scenario folder. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation); the "contract/lease rent formulas" and "crew/lease/fuel/conservation fixes" claims were re-verified, not copied.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including parsing the minified fallback schema JSON and the reference-yield baseline.
3. Light fixed-seed probe (`./node_modules/.bin/bun`) confirmed that `settle_crop_share` now accepts `triggerCents`/`bonusSharePct` (it rejects an unknown lease id rather than "additional properties") and that `lease_pasture` materializes a pasture field. Other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.

## Fresh bottom line

The lease-mechanics tree is **much more coherent than at v3**. Confirmed **FIXED since v3**: F3 (trigger-flex arguments now have a hand-written schema and are consumed), F4 (share settlement derives structure from the agreement and rejects fixed leases), F5 (phantom flex/crop-share payables removed from the obligation wall), F6 (renewal notice/renewal day stays at 185 with `yearIndex+1`), F7 (grazing leases materialize a field/parcel and record AUM basis — probe-confirmed), F8 (seeded lease now has a `parcelId`), F15 (the doc contradiction was corrected). F1/F2 remain fixed from the earlier pass.

Genuinely **still-open / partial**: F9 (improvement-compensation and early-termination helpers remain dead), F10 (`lease_notice`/`lease_renewal` deadlines still carry `enablingTool: null`), F11 (acreage reports still keyed by year/crop/acres, not leased ground), F12 (floor now enforced and 2/3 seeds profitable, but seed 1 still −478,835c and `tenant_farmer` is still a read-only probe), F13 (renegotiation expiry still inert), F14 (dead wrappers). No REGRESSED defects. Verdict: the term sheet is now enforceable end to end; the residuals are observability, dead helpers and the standing external calibration item.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | FIXED | Empty/zero-rent leases still rejected; Night crashes stay closed. |
| F2 | Blocker | FIXED | `create_lease` requires a catalog parcel and materializes a field; all structures expressible. |
| F3 | High | FIXED | Trigger-flex `triggerCents`/`bonusSharePct` now in the native schema and consumed. |
| F4 | High | FIXED | `settle_crop_share` derives structure from the agreement; fixed leases rejected. |
| F5 | High | FIXED | Obligation wall skips flex/crop-share phantom base rent. |
| F6 | Medium | FIXED | Renewal notice/renewal day 185 with `yearIndex+1`, not out-of-season 550. |
| F7 | Medium | FIXED (residual) | Grazing leases bind/materialize a field and parcel; AUM basis recorded. |
| F8 | Low | FIXED | Seeded `home_place_40` now carries `parcelId`. |
| F9 | Medium | still-open | Improvement-compensation/early-termination refund helpers have no tool path. |
| F10 | Low | still-open | `lease_notice`/`lease_renewal` deadlines still have no enabling tool. |
| F11 | Low | still-open | Acreage reports not keyed to leased ground; arbitrary acres still accepted. |
| F12 | Blocker | PARTIAL | Floor enforced, 2/3 seeds profitable; seed 1 negative, `tenant_farmer` read-only. |
| F13 | Medium | still-open | 14-day renegotiation expiry window still inert (all requests stored decided). |
| F14 | Low | still-open | Dead wrappers and auction tool-name doc mismatch remain. |
| F15 | Low | FIXED | Self-contradictory profitability claim removed from `validity-evidence.md`. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Opening lease, rent dues, notice/renewal deadlines |
| [stage-2-terms.md](stage-2-terms.md) | Fixed, flex-with-trigger, 50/50 crop-share contracts |
| [stage-3-rent.md](stage-3-rent.md) | Installments, Night rent settlement, renegotiation, improvement comp |
| [stage-4-notices.md](stage-4-notices.md) | Notice deadlines, termination, missed-notice renewal |
| [stage-5-crop-share-settlement.md](stage-5-crop-share-settlement.md) | Landlord splits, direct vs auction settlement |
| [stage-6-pasture.md](stage-6-pasture.md) | Per-acre/per-AUM grazing and the grazing asset |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed profitability and tenant NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — a normal public-tool call crashes Night.
- **Blocker** — a profitable lease-mechanics year is impossible.
- **High** — mischarges, double-charges, or hides a reachable mechanic.
- **Medium** — dead mechanics, out-of-season deadlines, observability gaps.
- **Low** — dead helpers, minor doc/schema drift.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
