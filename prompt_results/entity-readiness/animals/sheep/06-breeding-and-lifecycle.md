# Stage 06 — Breeding, lambing and lifecycle timing

**Verdict: partially functional.** The ewe breeding window (240 d / BCS 2.5), the 147-day gestation, the fractional 1.5-lamb litter and the pregnancy clock are live and agree across catalog and engine. The age gate is bypassed for the sheep flock because it has no age record, and there is no seasonal lambing window.

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Catalog cycle is `147 d gestation` | source-verified | `src/farmbench/catalog/data/animals/animals.json:83` |
| `BREEDING_WINDOWS.ewe = { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 147 }` | source-verified | `src/farmbench/engine/livestock-breeding.ts:39-44` |
| `REPRODUCTION_CURVES.ewe` is 147 d gestation, 45 d voluntary wait, 197 d target interval, **1.5** litter | source-verified | `src/farmbench/engine/livestock-growth.ts:420-446` |
| Gestation advances only on the Night phase and adds a fractional litter through `litterAccumulator` | source-verified | `livestock-breeding.ts:237-340` |
| Gestation loss is seeded from condition, health, disease and heat, capped at 0.25 | source-verified | `livestock-breeding.ts:352-373` |
| Pregnancy persists across the year boundary because `daysBred` is herd state and no year index participates in the due date | source-verified | `livestock-breeding.ts:66-84, 237-340`; `livestock-tick.ts:783-790` |
| The breed action gates on readiness, with `daysSinceBirth ?? minAgeDays` and `?? 9_999` rebreeding fallbacks | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:223-375` |
| The breed action has no day-of-year or season gate | source-verified | `registry-livestock-husbandry.ts:223-375` |
| `selectionIndex`/`inbreedingCoefficient` feed mating advice and progeny records | source-verified | `src/farmbench/engine/livestock-genetics.ts:234-347`; `livestock-cohorts.ts:1414, 1458` |
| `replacementRate` for sheep is 0.2 in the growth curve but the live cull path only uses it for swine | source-verified | `livestock-growth.ts:113-124`; `livestock-cohorts.ts:1574-1597` |
| 1.5-lamb average over repeated gestations | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:245-284` |

## End-to-end trace

- **Exposed.** `manage_livestock action:breed` (with `method`, `sireId`, `technicianId`, `nitrogenTankLevelPct`), plus `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`.
- **Reachable.** Requires a live herd with a breeding species (`ewe` for sheep), open status, readiness, cash if AI.
- **Executed.** `breedLivestock` → readiness gate → conception roll for AI → herd `breeding = { status: 'bred', daysBred, species }` → Night `advanceHerdGestation` → litter head increase.
- **Effective.** Head rises by the litter, the dam reopens, and a lost pregnancy mints nothing. The sire's EPDs travel into the herd projection.
- **Observable and recoverable.** `breeding.status`, calving due, and the parturition forecast are in the herd detail view; a `BREEDING_NOT_READY` refusal names the reason.
- **Settled and durable.** `litterAccumulator`, `breeding` and the head change persist across ticks and years.
- **Repeatable and economical.** Rebreeding is gated by a 45-day voluntary wait for ewes after the fallback age check.

## Findings

### SHEEP-03 (Medium) — the ewe age/condition gate falls back to "mature" when the flock has no age

`breedLivestock` computes `readinessAge = herd.daysSinceBirth ?? readinessWindow.minAgeDays` and `rebreedingStatus({ daysSinceBirth: herd.daysSinceBirth ?? 9_999 })` (`registry-livestock-husbandry.ts:324-346`). Bought sheep never receive `daysSinceBirth` (Stage 01), so both fallbacks fire and a flock bought today can be bred immediately, regardless of the catalog 240-day ewe floor. The genetics records created at purchase are stamped born today (`purchaseBirthDate(clock, ageDays ?? 0)`, `registry-livestock-sales.ts:2288-2291`), which contradicts treating the same animals as mature.
Fix: seed a real purchase age for sheep (Stage 01 fix), and make a missing age fail closed (`BREEDING_NOT_READY`) rather than assume maturity.
Positive scenario: a 200-day-old ewe is refused; a 250-day ewe at BCS 2.5 breeds. Negative scenario: an ageless herd is refused instead of silently bred.

### SHEEP-06 (Medium) — no seasonal lambing window

`BREEDING_WINDOWS` carries no season, and neither `breedLivestock` nor `advanceHerdGestation` checks the month or day. An agent can breed on any day and the 147-day gestation is purely a counter. The prompt's "breeding too late misses the lambing window" is therefore not modelled: there is no window to miss, and lambing can land in any season with no penalty.
Fix: add a species breeding-season gate (or at least a late-lambing penalty) to the ewe window and publish it in `get_herd_status`.
Positive scenario: breeding inside the window lambs normally. Negative scenario: breeding late is refused or priced with a clear reason.

### SHEEP-14 (Low) — advisory reproduction helper uses gestation days as maturity

`advanceReproduction` treats an open female as mature when `ageDays >= curve.gestationDays` (147 for ewes) rather than the 240-day breeding floor (`livestock-growth.ts:448-490`). It is documented as advisory (no live caller in the tick), so this is a consistency defect between two readiness authorities.
Fix: use `BREEDING_WINDOWS[species].minAgeDays` in the helper.
Positive scenario: a 150-day ewe is not marked breedable by the helper. Negative scenario: the live breed gate and the helper agree.

### Verified live

- **Too early:** age below 240 d or BCS below 2.5 is refused when the herd has a recorded age (`BREEDING_NOT_READY`); a sow inside its farrowing interval is refused (`REBREEDING_TOO_SOON`). An ageless ewe bypasses the age and rebreeding checks (SHEEP-03).
- **Gestation:** the prompt's "147 vs 150" ambiguity is resolved: both the catalog and the engine use **147** for ewes; 150 belongs to the doe. No drift.
- **Litter:** 1.5 is applied as a fractional accumulator, so two lambings average three lambs, not four.
- **Ram choice:** sire id is persisted in `breedingInputs` and drives the sire EPD growth projection; `selectMatings` ranks by selection index and inbreeding, but is advisory.
- **Replacement 0.2:** published on the growth curve but only wired into the swine cull floor, so it is advisory for sheep (documented as a projection).
