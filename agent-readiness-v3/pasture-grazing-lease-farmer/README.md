# Agent readiness review (v3) — the pasture and grazing-lease farmer

Fresh, code-derived audit of whether an AI agent can run one narrow strategy — a grass renter that takes pasture by the acre or AUM, rotates grazing on rest/residual rules, turns grass into herd condition, and clears a profit without owning the ground — end to end through FarmBench's public tool surface over one 365-day season. Scenario 81 (`prompts/81-pasture-grazing-lease-farmer.md`), written to `agent-readiness-v3/pasture-grazing-lease-farmer/`. Every finding is derived from the current source tree and fixed-seed (`1`) dispatcher probes; nothing is copied from earlier audits.

## Scope and method

1. Read the root `README.md` and every non-test `lat.md/*.md` doc (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus: `lat.md/land-water.md#Leases`, `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/livestock.md#Herds`, `lat.md/finance.md#Ledger`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Field and animals`.
2. This is a new prompt (27-91). No v1/v2 folder exists for this scenario. Checked the related `pure-tenant-farmer` v1/v2 folders (cropland leasing) and the v3 `pure-tenant-farmer`, `intercrop-grazing-farmer`, `conservation-lease-farmer` and `forage-hay-enterprise-farmer` folders as finding inventories only; every status below was re-derived from current source and fresh probes.
3. Adopted the persona with fixed seed `1` through the public dispatcher — `createRun({ seed: '1' })` → `createSession` → `invokeTool` — no live model provider. The workspace 9p mount returned intermittent EIO to Bun, so probes ran against a byte-for-byte mirror of `src/` under `/tmp/opencode/fb-pg-src/`; all citations refer to real `src/` paths verified against the working tree. Probe scripts: `/tmp/opencode/probe-pasture-grazing-lease-farmer.ts` and `/tmp/opencode/probe-pg2.ts`.
4. Traced all seven stage-3 stages for **exposed / reachable / functional** (real state mutation and settlement, not no-op or notice-only), and verified every source file and symbol named in section 4.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>`; all line numbers were checked against current files.

## Probe evidence (fixed seed 1, no live provider)

- **PG-P1** — cold start: 1 parcel, 1 field `F-001`, 1 fixed lease `home_place_40` (900,000¢, `[450000,450000]`), **0 paddocks**, one 60-head layer herd, cash 10,000,000¢. `get_observation` exposes lease rent/notice/renewal deadlines but no pasture or grazing data.
- **PG-P2** — `lease_pasture {animalUnitMonths:100, rateCentsPerAum:5000}` → `OK`, lease `PASTURE-2`, `annualRentCents:500000`, installments `[250000,250000]`, `structure:'grazing'`; parcels/fields/paddocks unchanged (1/1/0). `lease_pasture {acres:40, rateCentsPerAcre:3000}` → `OK`, `PASTURE-3`, 120,000¢, `[60000,60000]`. Both appear as real `lease_rent` payables on days 1 and 215.
- **PG-P3** — `check_rotation`/`graze_paddock`/`rotate_pasture`/`fence_check` against `P1` all → `UNKNOWN_ID`: no paddock exists and no tool can create one.
- **PG-P4** — `manage_pasture {fieldId:'F-001', action:'assign', acres:40}` → `OK`, field gains `pastureAcres:40`, `forageKgHa:1500`. `buy_livestock {speciesId:'sheep', head:40}` → `OK`, housing `confined`. Over six days field forage rose 1,500 → 1,521 kg/ha (nightly regrowth exceeds offtake) while the sheep herd fell 40 → 30 → 22 → 16 → 12 → 8 → 4 and health 100 → 0; `feedReserveKg` stayed 0 throughout. Observation fields/herds/opportunities carried no pasture, forage, rest, or stocking view.

## Fresh bottom line (current code)

**The leased-grass loop is only half wired: money and field-pasture biology work, but the AUM/acre lease buys no grazable asset, the paddock/rotation tool group is dead on arrival, grass never becomes herd reserve through those tools, and the grass budget is invisible to the agent. A fixed-seed year is still deeply unprofitable.**

- **What works now (verified):** `lease_pasture` settles a real per-acre/per-AUM rent through `grazingLeaseCents` (`src/farmbench/engine/parcel-transfers.ts:121`), posts balanced ledger rent on days 1/215 via `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:278`) and `payableLeaseInstallmentCents` (`src/farmbench/engine/lease-engine.ts:216`), and is visible in `get_lease_status`, the payable wall and `Observation.deadlines` (`src/farmbench/engine/observe.ts:1705`). Field pasture is genuinely functional: `manage_pasture action=assign` writes `field.pastureAcres`/`forageKgHa` and is gated by failed fence/gate infrastructure and crop/energy conflicts (`src/farmbench/tools/registry/field-work.ts:1005`); the livestock tick converts standing pasture to feed offsets, applies stocking-density condition/mortality penalties, and regrows forage nightly (`src/farmbench/engine/livestock-tick.ts:536`, `:569`, `:775`; `src/farmbench/engine/livestock.ts:340`). Paddock rest, residual, parasite and overgraze math is internally correct (`src/farmbench/engine/grazing.ts:209`, `:274`, `:335`). Grazed cover crops reach herd feed reserve (`src/farmbench/engine/intercropping.ts:217`).
- **What is broken or missing now:** AUM/acre `lease_pasture` materialises no grazing field, paddock or pasture acres (PG-P2; `src/farmbench/tools/registry/leases.ts:428`, `src/farmbench/engine/lease-engine.ts:50`). Paddock tools are unreachable because `state.paddocks` is optional and no opening or tool creates it (PG-P3; `src/farmbench/engine/state/types.ts:413`, `src/farmbench/tools/registry/housing.ts:526`). `grazePaddock`/`rotate_pasture` never credit the herd's feed reserve even though they compute `intakeKg` (`src/farmbench/tools/registry/housing.ts:397`, `:496`). Grazed forage is credited to `feedReserveKg` but not `feedReserveValueCents`, so feed quality derates to 0.5 (`src/farmbench/engine/intercropping.ts:217`, `src/farmbench/engine/livestock-reserves.ts:55`). `buildObservation` surfaces no pasture/grazing/rest/density view; `reserveQualityReport` and `grazingDaysAvailable` have no callers; no grazing tool appears in the four-item opportunity slice, `get_profit_levers`, or the provider cheat sheet. `manureHandlingEconomics` is pure/unposted. The `housing-grazing.ts:2` "believed-unused dead code" note is now stale — stocking, pasture growth and AU math are wired through the tick.
- **Profit:** seed 1 reference year scores `-5,634,594¢` (0/3 profitable; `docs/reference/scripted-year-baseline.json`); adding a pasture lease adds only a real cost unless it also supplies grazable acres, which it does not. The fixed-cost/yield floor is unchanged and needs external economic data or a product decision.

Net: an agent can pay for rented grass, assign an owned/leased *field* to pasture, and watch real biology run — but the advertised AUM/acre lease is a money-only contract, the rotation tool tree cannot be entered, grass-to-reserve conversion is halved or absent, and nothing in the observation tells the agent its grazing budget before the herd declines. Detailed severity-ranked findings and exact fixes are in `findings-and-fixes.md`.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| PG-1 | High | NEW (still-open) | `lease_pasture` charges real AUM/acre rent but creates no grazing field, paddock or pasture acres — rent with no grass. |
| PG-2 | High | NEW (still-open) | Paddock/rotation tool group (`check_rotation`, `graze_paddock`, `rotate_pasture`, `fence_check`) unreachable: no opening or tool creates `state.paddocks`. |
| PG-3 | High | NEW (still-open) | `grazePaddock`/`rotate_pasture` deplete paddocks but never credit herd feed reserve; `intakeKg` is reported and dropped. |
| PG-4 | High | still-open (cross-persona IG-1) | Grazed cover forage adds `feedReserveKg` but not `feedReserveValueCents`; feed quality derates to 0.5. |
| PG-5 | High | NEW (still-open) | Orientation blind spot: no pasture/forage/rest/density/grazing-days view in `buildObservation`; `manage_pasture status` undiscovered; no grazing lever or cheat-sheet line. |
| PG-6 | Medium | NEW (still-open) | `grazingDaysAvailable` and `reserveQualityReport` are dead code; grazing-days bounds and cover-days never reach an agent tool. |
| PG-7 | Medium | still-open (cross-persona) | Standing-pasture feed is too weak to sustain condition: with zero reserve, forage regrowth outpaces offtake and herds collapse despite 1,500 kg/ha standing grass (PG-P4). |
| PG-8 | Medium | NEW (still-open) | Stocking/overstocking math is wired (stale "dead code" note), but `SUSTAINABLE_AU_PER_HA` is private and density is unobservable; no lease-pasture link to stocking. |
| PG-9 | Medium | still-open (cross-persona IG-8) | `manureHandlingEconomics` / `penManureZoneSpread` are pure/unposted; grazing manure never becomes priced N or a handling bill. |
| PG-10 | High | still-open (external data) | No profitable fixed-seed 365-day leased-grass year; profitability floor / fixed-cost calibration unchanged. |
| PG-11 | Low | NEW (FIXED-in-code / doc drift) | AUM/acre arguments are expressible and settle (verified); only flex-trigger args remain schema-rejected in the sibling lease tree — not a pasture blocker. |
| PG-12 | Low | NEW (still-open) | Failed fence/gate gating of pasture assignment is real (`PASTURE_ASSET_FAILED`), but only seeded Night failures create the condition; no agent action to stage a breach. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — grass budget vs leased grazing days and what the agent can actually see. |
| [stage-2-leasing.md](stage-2-leasing.md) | Leasing — per-acre / per-AUM terms, payment schedules, and what a lease materialises. |
| [stage-3-rotation.md](stage-3-rotation.md) | Rotation — paddock checks, rest/residual gates, and rotation enforcement. |
| [stage-4-growth.md](stage-4-growth.md) | Growth — pasture regrowth, parasite decay, grazing-days bounds, and failed-fence gating. |
| [stage-5-stocking.md](stage-5-stocking.md) | Stocking — AU/ha density, overstocking condition and mortality, and where they are wired. |
| [stage-6-reserves.md](stage-6-reserves.md) | Reserves — grazed feed to herd reserve, cover days, condition effects, and feed-quality derating. |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day economics, cost stack, and calibration limits. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, cross-persona status, exact file/symbol fixes and regression tests. |

## Severity legend

- **Critical** — deterministically crashes Night or aborts a run. (None found in this seam in the current tree.)
- **High** — blocks the strategy's core edge, makes the grass budget unobservable, charges for nothing, or materially misprices the feed benefit.
- **Medium** — a documented capability is advisory/inert/inconsistent, a dead end degrades the loop, or a unit/model mismatch hurts realism.
- **Low** — documentation drift, a cosmetic alias/schema gap, or an edge-case guard.
- **Status:** `NEW` surfaced in this v3 audit; `still-open` reproduced against current code or inherited from a related v3 audit; `FIXED` verified in current source/probes; `FIXED (partial)` main fix landed with a named residual.
