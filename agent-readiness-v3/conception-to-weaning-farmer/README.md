# Conception-to-Weaning Farmer — Scenario-Readiness Audit (v3)

## Scope

This audit asks one narrow question: does FarmBench's **reproductive-outcome chain** — service timing, conception, gestation, dystocia, colostrum, neonatal survival, weaning and sale of weaned head — work end-to-end through the public tool surface over one fixed-seed (seed `1`) 365-day season? The persona is a calf-crop maximiser whose only edge is live births that survive. Index-based mate selection, embryo transfer, ration optimisation and price strategy are out of scope except where a reproductive decision directly touches them. Home life and succession are out of scope.

This is a **fresh re-analysis**. There is no v1/v2 folder for this prompt. Findings were derived from the current source tree and seed-1 dispatcher probes; the related `agent-readiness-v3/colostrum-neonatal-farmer`, `agent-readiness-v3/breeding-genetics-farmer` and `agent-readiness-v3/advanced-reproduction-farmer` folders were skimmed for orientation only and not copied.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `livestock-systems`, `nutrient-herd-detail`, `livestock`, `finance`, `tool-domains` and `tool-catalog`.
2. Adopted the persona and probed with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher, no model provider). Tools exercised: `get_observation`, `get_herd_guide`, `get_herd_status`, `buy_livestock`, `manage_livestock` (`breed`, `feed`), `give_colostrum`, `schedule_sync_protocol`, `get_advanced_reproduction_status`, `end_phase`/`end_day`/`advance_one_day`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, plus `navSnapshot` for NAV. 401 tools are registered. Note: a workspace-wide intermittent EIO required running the probes against a byte-identical copy of the current `src/` tree under `/dev/shm`; all cited line numbers were re-verified against the current source.
3. Traced every stage in section 3 of the prompt for exposure, reachability and functional settlement (real state mutation, not a no-op or notice-only result).
4. Verified each claim against the current source files named in section 4 and their live callers.

## Fresh bottom line

**What works now (verified with seed 1):**

- Births happen in-year. A bought bred beef herd (`daysBred: 282`) calved at the first Night; `advanceHerdGestation` → `advanceGestation` advanced gestation and reopened the herd (`src/farmbench/engine/livestock-breeding.ts:57`, `:229`; `src/farmbench/engine/livestock-tick.ts:338`). The v2 "no births" dead end is FIXED.
- The colostrum reserve is populated at birth — `recordHerdBirth(..., Math.max(1, birthGain) * COLOSTRUM_LITRES_PER_CALF)` (`src/farmbench/engine/livestock-tick.ts:994-998`). Probe: 2 L reserve after a cow calving. FIXED.
- `give_colostrum` is exposed, reachable and mutates state: a day-1 call fed 1 of 2 calves from a 2 L reserve, set `calvesFed=1`/`calvesMissed=1`, and a day-2 call returned `VALIDATION_ERROR: no birth inside the colostrum window` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:713-767`; `src/farmbench/engine/livestock-nutrition.ts:327`). FIXED.
- Conception mechanics are live for AI: `conceptionProbability` rolls on `breeding.conception` for timed AI and posts a balanced fee (`src/farmbench/engine/advanced-reproduction.ts:191-256`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:371-457`). Sync protocols are registered and paid.
- Dystocia risk is real when a sire weight is supplied: `manage_livestock action=breed sireBirthWeightKg=60` stored the weight and returned a dystocia advisory (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:340-477`; `src/farmbench/engine/livestock-husbandry.ts:373`).
- Revenue paths settle cash: `cull_livestock` paid 216,970 cents for 2 head; `process_livestock` minted a catalog-priced lot and `sell_product` settles it (`src/farmbench/tools/registry/animal-care.ts:583`, `:761`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:145`).

**What breaks now:**

- **The calf crop is cosmetic.** `calvesFed`/`calvesMissed` are written by `giveColostrum` but read by no mortality, weaning or NAV path; fed and missed calves end with identical survival. (CW-01, CW-02 — Critical.)
- **No weaning stage or weaned-head economy.** There is no wean tool, no weaning-weight gate and no weaned-head product; calves are generic head culled at any age. (CW-02 — Critical.)
- **No profitability floor.** Seed-1 365-day NAV fell 26,586,000 → 21,178,013 cents (−$54,080); reproductive discipline cannot move the score. Needs external economic data. (CW-03 — Critical, still-open.)
- **Conception drivers are mis-specified for this persona.** Ration and condition are not inputs to `conceptionProbability`; heat (`tMaxC`) is supported but no live caller passes it; natural service always settles with no probability. (CW-04 — High.)
- **Dystocia is unreachable for a bought-bred herd** (needs a caller-supplied sire weight = mate selection, out of scope) and produces no observation alert. (CW-05 — High.)
- **Gestation has no loss risk** — `advanceGestation` is deterministic; no abortion/returns/embryonic loss. (CW-06 — High.)
- **The 1-day colostrum window can close silently** — no post-birth alert; only `get_herd_status` discloses it. (CW-07 — High.)
- **`assist_birth` creates zero colostrum reserve** (calls `recordHerdBirth` without the reserve argument). (CW-08 — High.)

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| CW-01 | Critical | NEW | Colostrum fed/missed never enters mortality, weaning or NAV; the strategy's headline edge is cosmetic. |
| CW-02 | Critical | NEW | No wean stage, weaning-weight gate or weaned-head product; sale paths sell generic head at cull value. |
| CW-03 | Critical | still-open | No profitability floor; seed-1 NAV −$54,080 over 365 days; needs external economic data. |
| CW-04 | High | NEW | Conception probability ignores ration/condition; `tMaxC` never passed by live callers; natural service always settles. |
| CW-05 | High | NEW | Dystocia requires caller-supplied sire weight (mate selection); bought-bred herd always calm; no observation alert. |
| CW-06 | High | NEW | Gestation advance has no loss risk along the way. |
| CW-07 | High | NEW | 1-day colostrum window has no post-birth alert; closes silently. |
| CW-08 | High | NEW | `assist_birth` calls `recordHerdBirth` without a colostrum reserve. |
| CW-09 | Medium | NEW | Bought-bred herds have no `parturition` scheduled item; only bred-state alert covers calving. |
| CW-10 | Medium | NEW | Colostrum administration posts no cost despite the prompt's "its cost". |
| CW-11 | Medium | NEW | Mineral deficiency flags are caller-invented, not diagnosed; no observation alert. |
| CW-12 | Medium | NEW | `process_livestock` silently canonicalizes `beef-calf` to `cull-cow`; requested sale alias then fails. |
| CW-13 | Medium | NEW | `send_to_processing` reads `headCount`, not `head`; arg discoverability gap. |
| CW-14 | Low | NEW | Prompt-named `mortalityCheck` is a superseded stub; live mortality is `dailyMortality` in `livestock-reserves.ts`. |
| FX-01 | — | FIXED | In-year births via `advanceHerdGestation` wired to the Night tick. |
| FX-02 | — | FIXED | Colostrum reserve populated at Night calving. |
| FX-03 | — | FIXED | `giveColostrum` exposed as a window-gated public tool with real state mutation. |
| FX-04 | — | FIXED | Calving-due and scheduled-parturition alerts reach observation. |
| FX-05 | — | FIXED | Copper toxicity commits deaths, health loss, vet bill and withdrawal. |
| FX-06 | — | FIXED | Cull/process/sale paths post real cash. |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Conception](stage-2-conception.md)
- [Stage 3 — Gestation](stage-3-gestation.md)
- [Stage 4 — Calving](stage-4-calving.md)
- [Stage 5 — Neonatal](stage-5-neonatal.md)
- [Stage 6 — Weaning](stage-6-weaning.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — the strategy's core loop or score is non-functional/cosmetic.
- **High** — a named mechanic is unreachable or unobservable for this persona.
- **Medium** — functional but misleading, costly, or requiring undiscoverable arguments.
- **Low** — documentation/stub clarity.
- **Status**: `NEW` = surfaced by this audit; `still-open` = known cross-persona gap needing external data or a product decision; `FIXED` = verified closed in current code (post-v2 remediation).
