# Findings and fixes — small-ruminant sheep / lamb farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. A light seed-1 probe confirmed relevant tool registration; full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed**; no probe result is fabricated. v3 IDs are retained; **status is v4 status**.

Severity: **S1** = crash/exploit/validity destroyed; **S2** = advertised action dead or enterprise killed; **S3** = visibility/calibration/doc gap. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.

---

## N3 — S2 — still-open — A bought flock starves before feed can arrive

**Evidence.** `buyLivestock` seeds a herd with `feedReserveKg: 0` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1166`). In `updateLivestock`, `shortfallMortalityRate = (1-feedSufficiency)*0.02 + (1-waterSufficiency)*0.035` (`src/farmbench/engine/livestock.ts:235-240`) = 0.055 when reserves are empty, charged each phase (four times per day) with `Math.ceil(head * rate)`. `husbandry_task feed`/`water` record care but move no inventory. Source-verified, runtime not re-probed.

**Exact fix.** Scale the shortfall rate by the per-tick fraction (divide by ticks-per-day from `src/farmbench/core/calendar.ts`), seed a minimum feed/water reserve on purchase (or gate on an assigned pasture/inventory lot with `enablingTool:'manage_pasture'`), make care tasks move a standard ration, and add a fixed-seed regression that 20 bought sheep remain ≥18 after two days.

## F8 / N4 — S2 — still-open — Grazing gates exist but no paddocks can be created

**Evidence.** `check_rotation`/`graze_paddock` are registered and call the real engine functions (`src/farmbench/tools/registry/housing.ts:239,325,457,482`), but a standard opening has `paddocks: []` and there is no create/seed path — the only writers are these same tools. `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:264`) has no `paddockId`, so the advertised schemas cannot target a paddock. Source-verified, runtime not re-probed.

**Exact fix.** Add `manage_pasture action:'create_paddock'` (or seed paddocks in the opening scenario); add `paddockId`/`toPaddockId`/`days`/`tMinC` to `COMMON_TOOL_ARG_KEYS`; add a schema-parity and rest-gated rotation regression.

## F11 — S3 — still-open — Thin sheep orientation

**Evidence.** `careStatus` reasons remain `feed|water|bedding|vet|inspection` (`src/farmbench/engine/care.ts`), `get_species_status` returns a bare `due` count, and sheep alerts carry no `enablingTool` (`src/farmbench/tools/registry/species-husbandry.ts`, `src/farmbench/tools/registry/herd-work.ts`). Observation now shows `healthPct`/`avgWeightKg`/`withdrawalTicks` and a `wool` lever, but no `lamb` lever. Source-verified, runtime not re-probed.

**Exact fix.** Extend care status with sheep chores, return alert objects with `enablingTool`, and add a `lamb` opportunity keyed to `process_livestock`.

## F12 — S3 — still-open — Procedure gates and per-head costs

**Evidence.** The species gate works (`src/farmbench/engine/routine-husbandry.ts:16-118`, `SPECIES_NOT_ALLOWED`). Operator skill is now consulted in one procedure path (`numberArg(input,'skill', operator?.skill ?? 1)`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:707`), but the owner-only path still defaults to 1 (`:1326`) and `skill` remains absent from the advertised schema, so `SKILL_TOO_LOW` still cannot fire for the persona. Cost is `procedure.costCents * max(1, herd.head)` (`routine-husbandry.ts:126-129`). Landed labor work (failed-review withholding at `src/farmbench/engine/labor-system.ts:799`, `OPERATOR_EXHAUSTED` at `src/farmbench/engine/delegation.ts:463` and `tool-codes.ts:270`) helps crewed farms only. Source-verified, runtime not re-probed.

**Exact fix.** Add `skill`/`operatorSkill` to fallback keys and expose owner skill; publish the per-head basis or switch flock procedures to a flat muster fee.

## F16 — S3 — still-open — Advisory forage and duplicate constants

**Evidence.** `setForageBudget`/`forageCoverDays`/`forageAlerts` (`src/farmbench/engine/forage.ts`) only drive an alert; predator/control ids are duplicated between `src/farmbench/engine/predation.ts` and `src/farmbench/engine/state/invariants-livestock.ts`; a control's `permit` is written but not consumed by the risk math. Source-verified, runtime not re-probed.

**Exact fix.** Enforce or relabel the forage budget; import one shared predator constant set; consume or remove write-only fields.

## F4-residual / N1-residual / F13-residual — S3 — still-open — Minor residuals

**Evidence.** Two wool-yield constants remain (`WOOL_KG_PER_HEAD = 3.5` at `src/farmbench/engine/animal-enterprises.ts:21` vs `WOOL_LB_PER_SHEEP_SHEARING = 8` at `src/farmbench/engine/livestock-husbandry.ts:1253`); `cull_livestock` skips the arrival-standstill gate applied by the other sell paths; the vaccine roll uses hard-coded seed `'farmbench'`. Source-verified, runtime not re-probed.

**Exact fix.** Unify wool yield through one `takeWoolClip` entry; route cull sales through the standstill gate; pass the dispatcher seed into the vaccine roll.

---

## FIXED paths preserved (re-derived, no new probe)

F1 `uniqueNoticeId` (`src/farmbench/core/ids.ts`); F2 `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24,148`); F3 `runWeighSession` uses `DEFAULT_CULL_WEIGHT_KG[species] ?? 80` (`src/farmbench/engine/herd-work.ts:190-195`); F4 both shear paths share `woolLastShearYearIndex` (`animal-enterprises.ts:154`, `src/farmbench/tools/registry/animal-care.ts:286-306`); F5 `process_livestock` mints a `lamb` lot (`animal-care.ts:761-929`) and `collect` is limited to wool (`src/farmbench/tools/livestock/registry-livestock.ts:183-187`); F6 `runHoofTrimSession` (`herd-work.ts:205-226`); F7 `guardian_dog` catalog row + `canonicalSpeciesId('dog')`; F9 `adjustedHealthPct` deducts grazing penalty (`src/farmbench/engine/livestock-tick.ts:247-257`); F10 feed/water record care; F13 cold-chain roll (`animal-care.ts:256-281`); F14 housing headroom at purchase (`registry-livestock-sales.ts:849-866`); F15 processor slots (`src/farmbench/tools/registry/markets.ts`); N1 drench withdrawal returned (`herd-work.ts:270-299`); N2 `manage_predation` control ids documented (`src/farmbench/tools/registry/predation.ts:29`). The post-v3 adult-purchase birth-date fix (`src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate`) makes buying breeding-age ewes invariant-safe.

---

## v3 findings now closed by applied fixes

- **CROSS** — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no sheep-specific band and sheep-pure NAV not re-probed.
- No other v3 `still-open`/`NEW` sheep finding was closed; F8/N4, F11, F12, F16, N3 and the F4/N1/F13 residuals remain open as above.

## Recommended fix order

1. N3 (bought-flock starvation) — voids the core loop's economics.
2. F8/N4 (paddock creation + schema) — unlocks rotational grazing.
3. F11/F12/F16 and residuals — observability and calibration polish.
4. Preserve all FIXED paths and their regression tests.
