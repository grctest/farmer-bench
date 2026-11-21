# Small-ruminant sheep / lamb farmer — agent-readiness audit (v3 re-analysis)

## Scope

This folder audits FarmBench for **agentic readiness under one narrow strategy**: a
small-ruminant farmer running sheep for **wool and lamb**, plus pasture, shearing,
hoof/parasite care, guardian-dog support and cull sales. It is a fresh re-analysis
against the current tree, not a copy of
`agent-readiness/small-ruminant-sheep-lamb-farmer/` (v1) or
`agent-readiness-v2/small-ruminant-sheep-lamb-farmer/` (v2). Those folders were read
for context only; every finding below was re-derived from current source and seed-1
dispatcher probes.

Scope guardrails: cattle, pigs, bees, dairy, poultry, apiary and crop-for-sale trees
are excluded except where they supply forage or a sale path for sheep products.
Owner home life and succession are out of scope; owner fatigue is in scope only as
an operational capacity constraint.

## Method

1. Read every non-test `lat.md/*.md` design doc plus root `README.md`, with special
   attention to `livestock-systems`, `livestock`, `nutrient-herd-detail`,
   `community-welfare`, `environmental-systems`, `events-markets`,
   `marketing-channels`, `tool-catalog`, `tool-plumbing`, `tools`, `simulation`,
   `scheduler` and `agent-readiness`.
2. Read the v1 and v2 audit folders for this scenario for reference only. No line
   number or status was trusted from them.
3. Adopted the persona and drove fixed-seed (`seed: '1'`) probes through the real
   public dispatcher (`createRun` → `createSession` → `invokeTool` →
   `end_phase`/`end_day`), provider-free. Probes covered advertised schemas,
   acquisition, registration, all sheep chores, guardian dogs, routine procedures,
   the three herd-work sessions, both shearing paths, predation controls, grazing
   tools, forage, wool/lamb/cull sales, and a full 365-day advance. Results are
   cited in the stage docs.
4. Traced each of the seven stages in the prompt's section 3 for **exposed /
   reachable / functional** (real state mutation and settlement, not notice-only).
5. Verified every finding against the current `src/**` files named in section 4;
   citations use current line numbers.

## Fresh bottom line (current tree)

The narrow sheep branch is **functionally complete at the tool boundary and much
better than v2 reported**, but it is not yet a clean, self-describing playable
season, and it is not profitable on a fixed seed.

What works now (verified this pass): same-day input orders settle; `buy_livestock`
is expressible from the advertised schema; buying a `guardian_dog` and performing
`walk_guardian_dogs` both work (F7 closed); the hoof-trim herd-work session can be
booked and completed via `manage_herd_work trim` (F6 closed); the stocking-condition
sign is corrected and per-species (F9 closed); feed and water reserve tools now
record care (F10 largely closed); the vaccine cold chain now gates a real
vaccination outcome (F13 closed); `checkHousingCapacity` and processor daily
capacity are enforced and an adult/age-day purchase is accepted (F14/F15 closed);
`manage_predation` documents and validates its `controlId` values (N2 closed);
drench now reports withdrawal ticks and the residue-tested products it gates, and
the observation shows herd withdrawal ticks (N1 largely closed); and the two
shearing paths share one annual stamp so one clip cannot be double-credited.
`process_livestock` mints a real catalog-priced `lamb` lot and `collect` refuses to
relabel wool as lamb (F5 closed). A 365-day no-input run advances without a crash
(year rolls to 1, zero tool rejections).

What still breaks or misleads now:

- **S2 NEW (N3):** a bought flock starts with **zero feed and water reserves**, and
  the daily 5.5% shortfall mortality is applied on every one of the four daily
  ticks. A 20-head flock falls to ~15 within one day and to 0 by day 6 unless the
  agent orders feed and passes an explicit `inventoryLotId`. The care-ledger path
  (`husbandry_task feed`/`water`) records care but adds **no physical reserve**, so
  following the care-due alerts alone starves the flock. This is the single most
  damaging operational trap for this persona.
- **S2 still-open (F8, evolved):** `check_rotation`/`graze_paddock` tools now exist
  and `rotate_pasture` calls them, but a standard opening has **no paddocks** and no
  tool creates them, and the advertised schemas omit `paddockId`, `days` and
  `tMinC`. The grazing-gate tools are therefore still unreachable in a standard
  run; field-level `manage_pasture assign` is the only working pasture path.
- **S3 residuals:** `get_species_status` still returns a bare count and sheep
  chores name no enabling tool (F11); routine procedures still charge per head and
  the advertised `manage_livestock` schema omits `skill`, so the skill gate is
  inert for native callers (F12); `cull_livestock` still skips arrival standstill
  that the sell path applies (N1 residual); `shear_wool` and `husbandry_task shear`
  use different yield constants and only the care path stamps heat relief (F4
  residual); the forage budget is advisory, predator constants are duplicated, and
  a control's `permit` is write-only (F16).
- **Cross-cutting, externally sourced:** with no fixed-cost/yield calibration the
  reference loses about $50k per seed and there is no profitability floor; a
  fixed-seed sheep year cannot pay back feed, shearing labour and disease control
  as shipped. AI/agent profitability is not achieved.

## Findings at a glance

Legend: **FIXED** = v1/v2 finding re-derived against current source and verified
closed; **still-open** = confirmed present in current source; **NEW** = found this
pass. Severity: **S1** blocker, **S2** major, **S3** minor/moderate. IDs match
`findings-and-fixes.md`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | S1 | FIXED | Same-day `order_input` calls settle with distinct notice ids. |
| F2 | S1 | FIXED | `buy_livestock` schema exposes `species`/`head`. |
| F3 | S1 | FIXED | Weigh defaults to `DEFAULT_CULL_WEIGHT_KG`; cull arbitrage closed. |
| F4 | S1 | FIXED (S3 residual) | One clip per flock-year; yield constants and heat relief still split. |
| F5 | S1 | FIXED | `process_livestock` mints a real `lamb` lot; `collect` is wool-only. |
| F6 | S2 | FIXED | `manage_herd_work trim`/`runHoofTrimSession` completes the session. |
| F7 | S2 | FIXED | `guardian_dog` is buyable and `walk_guardian_dogs` works. |
| F8 | S2 | still-open (evolved) | Rotation tools exist but no paddocks can be created and schema omits `paddockId`. |
| F9 | S2 | FIXED | Overstocking now reduces health; sustainable Au/ha is per species. |
| F10 | S2 | FIXED (see N3) | Reserve tools now record care; deeper starvation trap remains. |
| F11 | S3 | still-open (partial) | Sheep dues absent from `careStatus`; `get_species_status` is a count; alerts name no tool. |
| F12 | S3 | still-open (partial) | Species gate now works; per-head costs and inert `skill` schema remain. |
| F13 | S3 | FIXED | Vaccine efficacy now gates a real `vaccinate` outcome. |
| F14 | S3 | FIXED | Purchases check housing headroom and accept adult/age-day stock. |
| F15 | S3 | FIXED | Processor daily capacity enforced; purchase accepts age. |
| F16 | S3 | still-open | Forage budget advisory; duplicate predator constants; `permit` write-only. |
| N1 | S3 | FIXED (residual) | Drench discloses withdrawal; `cull_livestock` still skips standstill. |
| N2 | S3 | FIXED | `manage_predation` enumerates `controlId`s and the permit rule. |
| N3 | S2 | NEW | Zero-reserve bought flocks starve fast; care-ledger feed adds no feed; per-tick shortfall mortality. |
| N4 | S3 | NEW | Grazing-gate tool schemas omit `paddockId`/`days`/`tMinC`; no paddock-creation tool. |

## Document map

- [stage-1-orientation.md](./stage-1-orientation.md) — care-due view, species/welfare status, alerts.
- [stage-2-acquisition.md](./stage-2-acquisition.md) — buying sheep and guardian dogs, feed/minerals, pasture, housing.
- [stage-3-registration-and-chores.md](./stage-3-registration-and-chores.md) — species detail, chores, feed/water care.
- [stage-4-routine-procedures.md](./stage-4-routine-procedures.md) — dehorn, castrate, tag, hoof trim, dental.
- [stage-5-health-and-shearing.md](./stage-5-health-and-shearing.md) — vaccination, FEC drench, shearing, cold chain.
- [stage-6-predation-and-pasture.md](./stage-6-predation-and-pasture.md) — predation controls, rotation, stocking, hay.
- [stage-7-sale-and-profit.md](./stage-7-sale-and-profit.md) — wool/lamb/cull sales and season profitability.
- [findings-and-fixes.md](./findings-and-fixes.md) — severity-ranked findings, v1/v2 status, exact fixes, new findings.

All statements describe the repository at re-analysis time. Source citations use
current line numbers; `lat.md` links give the design intent.
