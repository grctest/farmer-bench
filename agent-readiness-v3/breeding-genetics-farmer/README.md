# Breeding and Genetics Farmer — Scenario-Readiness Audit (v3)

## Scope

This audit evaluates whether FarmBench's narrow **genetics tech tree** is exposed, reachable, and functional end-to-end through the public tool surface over one fixed-seed (seed `1`) 365-day season. The persona ranks parents by selection index under an inbreeding ceiling, books synchronisation and timed AI, performs donor-to-recipient embryo transfer, times gestation, and culls on value. Ration formulation, grazing, housing, and price strategy are out of scope except where a breeding decision changes them. Home life and succession are out of scope.

This is a **fresh re-analysis** derived from current source and seed-1 dispatcher probes. No v1/v2 audit folder exists for this prompt; the related `agent-readiness-v2/cow-farmer` audit was skimmed for reference only. All findings below were re-derived from current code and probes.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`).
2. Adopted the persona and probed with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher, no model provider). Tools exercised: `get_genetics`, `manage_livestock` (`mating_plan`, `breed`, `cull`-adjacent actions), `buy_livestock`, `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`, `cull_livestock`, `manage_livestock` (`auction`, `sell`), `get_observation`, `end_phase`/`end_day`, plus `snapshot` for NAV.
3. Traced every stage in section 3 of the prompt for exposure, reachability, and real state mutation/settlement.
4. Verified each claim against the current source files named in section 4 of the prompt and their live callers.

## Fresh bottom line

**What works now (verified with seed 1):**

- The selection-index / inbreeding machinery is **no longer dead code**: `selectionIndex`, `selectMatings`, `inbreedingCoefficient`, and `expectedProgeny` are live in `manage_livestock action='mating_plan'` and `get_genetics` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:174-196`, `:573-631`). Given candidate arrays, the dispatcher returns ranked recommendations with accepted/rejected reasons. (Post-v2 fix.)
- `breed` (natural and AI) is reachable and settles: natural service always breeds; AI rolls conception on `livestock` with a fee (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:206-534`).
- Gestation advances and calving works: `advanceGestation` is now called by `advanceHerdGestation` (`src/farmbench/engine/livestock-breeding.ts:246`) from the Night tick (`src/farmbench/engine/livestock-tick.ts:338`). Engine probe: a bred herd at `daysBred=283` calves and adds head. (Post-v2 fix.)
- The `parturition` scheduled item is now consumed (`parturitionLivestock`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1278-1372`) and published in observation (`src/farmbench/engine/observe.ts:707-722`); colostrum reserve is passed at birth (`:1343-1356`). (Post-v2 fixes.)
- Assisted reproduction is genuinely wired: `schedule_sync_protocol` and `transfer_embryo` are registered, paid, and mutate state; `advanceReproductionNight` runs in the shared Night pass (`src/farmbench/engine/labor-system.ts:544`) and pending-AI alerts reach `buildObservation` (`src/farmbench/engine/observe.ts:922`). Probe: an ovsynch booked on day 1 resolved at Night on day 11 (`completed:true`, `succeeded:true`) and wrote `breeding.status='bred'`.
- Ledger postings for protocol ($320), embryo transfer ($2,500), AI service, and cull payouts are balanced and derive cash from the posted ledger (`src/farmbench/engine/advanced-reproduction.ts:105-124`).
- The genetics ledger cap (`GENETICS_LEDGER_CAP = 400`, `src/farmbench/engine/livestock-cohorts.ts:75`) matches the invariant bound (`MAX_ADVANCED_SYSTEM_ENTRIES = 400`, `src/farmbench/engine/state/invariants-advanced-systems.ts:33`) and `appendGeneticsRecord` trims safely (`:826-845`).

**What breaks now:**

- **No reachable path to a breedable herd inside one year.** Buying an adult/aged animal — the only way to clear the 450-day cow age floor — writes a negative `bornYearIndex` into the genetics ledger and **crashes the run on the next tick** (`TypeError: genetics record … is invalid`). Buying with no age survives, but `daysSinceBirth` starts at 0 after the first Night, the 60-day voluntary wait applies, and 450 days cannot be reached in 365 days. The only breeding window is day 1 before the first Night. (BG-01, BG-02 — Critical.)
- **Pedigree truth is disconnected.** `get_genetics` computes inbreeding only from caller-supplied `ancestors`; the real ledger helpers `pedigreeInbreedingPct` / `geneticsStatusForHerd` have zero live callers, and newborn records hardcode `inbreedingCoefficient: 0`. (BG-04, BG-05.)
- **Genetic gain is cosmetic.** Offspring EPDs are drawn around fixed constants (0.5 sire / 0.3 dam), not inherited from ranked parents; no EPD or inbreeding term reaches sale prices or NAV. (BG-05, BG-13.)
- **Candidate arguments are not expressible via the provider-facing schemas** of `manage_livestock` and `get_genetics`, so a native tool-caller sees `recommendations: []` by default. (BG-03.)
- **Embryo transfer has no donor accounting** and no genotype link to the donor; `cull_livestock` bypasses the arrival standstill; timed AI is not economically better than plain AI. (BG-07, BG-08, BG-09.)

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| BG-01 | Critical | NEW | Adult/aged `buy_livestock` writes negative `bornYearIndex`; invariant crash on next tick. |
| BG-02 | Critical | NEW | No-age purchase is breedable only in the day-1 pre-Night window; age floor unreachable in 365 days. |
| BG-03 | High | NEW | `sires`/`dams`/`epds`/`ancestors`/`maxPairs` absent from `manage_livestock` and `get_genetics` input schemas. |
| BG-04 | High | NEW | Real pedigree helpers (`pedigreeInbreedingPct`, `geneticsStatusForHerd`) have no live callers. |
| BG-05 | High | NEW | Newborn EPDs drawn from fixed constants; `inbreedingCoefficient` hardcoded 0; no gain propagation. |
| BG-06 | High | NEW | Genetics ledger/birth records only exist under realism `cohort`/`individual`, not default `standard`. |
| BG-07 | High | NEW | Embryo transfer has no donor accounting and no donor-genotype link. |
| BG-08 | High | NEW | `cull_livestock` bypasses arrival standstill / quarantine / withdrawal gates. |
| BG-09 | Medium | NEW | Timed AI net conception ≤ plain observed AI while costing ~9x more. |
| BG-10 | Medium | NEW | Observation has no mating advice, selection-index ranking, or inbreeding-ceiling headroom. |
| BG-11 | Medium | NEW | `feedlot` excluded from `breedable()` for sync/ET although `breed` accepts it. |
| BG-12 | Medium | NEW | `replacementRate`, `DEFAULT_REPLACEMENT_RATES`, `projectHerdStructure` have no live callers. |
| BG-13 | Medium | NEW | Genetics has no effect on sale price or NAV; genetic discipline is not rewarded within a year. |
| F-A | — | FIXED | `selectMatings`/`selectionIndex`/`inbreedingCoefficient` now wired to tools (was advisory-only in v2). |
| F-B | — | FIXED | `advanceGestation` now called by `advanceHerdGestation`/Night tick; calving works. |
| F-C | — | FIXED | `breed` default `gestationDays` now uses `BREEDING_WINDOWS` (283 for cow), not 150. |
| F-D | — | FIXED | `parturition` scheduled item consumed and surfaced; no longer dead. |
| F-E | — | FIXED | Colostrum reserve passed at parturition (v2 dead end closed). |
| F-F | — | FIXED | `advanceReproductionNight` wired into Night; pending-AI alerts in observation. |
| F-G | — | FIXED | Genetics ledger cap 400 aligns with invariant bound; trims safely. |
| F-H | — | FIXED (partial) | `buyLivestock` accepts `adult`/`ageDays`/`bred`/`daysBred`, but see BG-01 (crash). |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Mate selection](stage-2-mate-selection.md)
- [Stage 3 — Breeding windows](stage-3-breeding-windows.md)
- [Stage 4 — Assisted reproduction](stage-4-assisted-reproduction.md)
- [Stage 5 — Culling](stage-5-culling.md)
- [Stage 6 — Ledger bounds](stage-6-ledger-bounds.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — run crashes or a core persona action is unreachable; blocks the scenario outright.
- **High** — a headline capability is missing/decoupled from real state; the strategy cannot deliver its stated edge.
- **Medium** — the action works but is uneconomical, unwired to decision support, or leaves a narrower gap.
- **FIXED** — a v2-era defect verified closed in current code; kept for continuity, not an open finding.
- **NEW** — surfaced by this fresh audit; no corresponding v1/v2 item.
