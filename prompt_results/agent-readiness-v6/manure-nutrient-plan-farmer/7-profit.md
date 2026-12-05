# Stage 7 — Profit / repeatability

Gate verdict: **Not verifiable economically; Partially functional technically** (source-verified; runtime not re-probed). No source path proves a profitable 365-day manure-persona run, and the published reference artifact is unprofitable on seeds 1–3 (committed-artifact).

## Evidence matrix

| Channel | Tool/engine | Cash/NAV effect | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Facility registration | `registerManureFacility` via `pay(...,'storage')` | cash ↓ cost; NAV residual via `manureFacilityNavCents` inside structures (`scoring.ts:101-102`, helper `scoring-nav-helpers.ts#manureFacilityNavValueCents`) | `engine/manure-storage.ts:366-390` | source-verified | Settled~ (residual < cost assumed; not audited numerically) |
| MMP initial/annual fees | `fileManureManagementPlan` | cash ↓ 25,000 (+25,000 construction quote) / annual clamp(15c×AU,1500,50000)×dueYears | `tools/registry/compliance.ts:129-145` | source-verified | Settled |
| Overflow + late/construction fines | Night sweeps | cash ↓ fines 8k–18k episode / 25k once / 10% late capped 45k | `engine/manure-storage.ts:589-598`; `engine/compliance.ts:559-692` | source-verified | Settled |
| Haul sell | `haulManure(sell=true)` | cash += kg×price − freight(**caller distance, default 0**) | `engine/manure-storage.ts:778-813` | source-verified | **Economically exploitable (MF-A)** |
| Compost apply | `applySoilAmendment` + nutrients | cash ↓ catalog compost × acres (MF-E) + soil N/P/K value via future yield (unpriced at application) | `engine/soil-amendments.ts:276-300` | source-verified | Settled~ |
| Field nutrient value | `applyManure` scaled soil | no cash; yield effect downstream; spreading labour `not_modeled` | `tools/registry/manure.ts:734-735` | source-verified | Effective, cost-free |
| Soil/quality NAV | `computeNav` environmental bucket | signed adjustment incl. soil N/P/K (`scoring.ts:95-96`) | `engine/scoring.ts#computeNav` | source-verified (existence) | Settled |

## Reconciliation (source arithmetic, no run)

- A compliant year-0 loop costs: registration (capacity×0.4–1.2c/kg) + 25,000c initial (+25,000c if ≥1000 AU effective) + cure-labour lump at first cure + compost re-charge per acre, with **zero** annual fee inside horizon (stage 6). Revenue levers: haul-sell at catalog/provisional 1.2c/kg minus freight (0 if distance omitted), and unpriced soil nutrients (no spreading cost). The loop's apparent margin is therefore dominated by two modelling gifts (MF-A, free spreading) and one double-charge (MF-E) — sign cannot be established from source alone.
- Repeat cycle: storage→apply (sync-drawn, Night-skipped) and storage→pile→3 turns (7d apart)→60d cure→apply are both source-complete and repeatable in year ≥0 with new windrow ids from cumulative `windrowFeedKg` sequence (`buildCompostPile:879-888`). Year boundary: haul cap resets per `yearIndex` (`haulsForYear`), overflow marks persist correctly, MMP anniversary rolls to year 1.
- Committed-artifact economics: `README.md:3` published scripted reference is **unprofitable** seeds 1–3 (−23.0M/−27.5M/−16.6M cents); `CHANGELOG.md:17` notes only seed 3 profitable in an earlier artifact generation — inconsistent generations, neither is this persona. Per prompt §2/§3, neither establishes manure-persona profitability.

## Gate assessment

Repeatable ✓ (source), economical ✗/unproven, Settled ✓ postings once-only. **Technical: Partially functional. Economic: Not established (do not claim profitable 365-day season).**
