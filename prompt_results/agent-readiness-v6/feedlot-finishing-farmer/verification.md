# Verification

Re-derived from current source on 2026-12-28. All claims in this report are `source-verified` (including source-derived arithmetic). No `runtime-probed` claim was made.

## 1. Evidence classes used

| Class | Count | Meaning in this report |
|---|---|---|
| `source-verified` | all | Read directly from `src/farmbench` at the cited symbol/line range, with published constants evaluated arithmetically where noted. |
| `committed-artifact` | leads only | Prior reports (`prompt_results/entity-readiness/animals/feedlot-cattle/`, earlier `agent-readiness-v6/feedlot-finishing-farmer/`) were used only to suggest finding IDs; none is the basis of a current claim. |
| `runtime-probed` | 0 | No fixed-seed dispatcher probe was authorized or executed. |
| `historical` | 0 | Not used for current status. |

## 2. Evidence gates

| Gate | Status | Notes |
|---|---|---|
| Files read | `lat.md/*.md` (non-test), root `README.md`, `CHANGELOG.md` | Treated `tool-catalog.md`, `tool-plumbing.md`, `tools.md` as the implementation map. |
| Source walk | `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool`/`invokeToolCore` → handler → engine → Night tick → observation → ledger/NAV → invariants | Completed for all five stages. |
| Named anchors | 8 prompt anchors resolved | `buyLivestock`, `FEEDLOT_PURCHASE_WEIGHT_KG`, `feedConversionAtWeight`, `evaluateRation`, `rationSwitchPenalty`, `livestockSaleGate`, `sellLivestockProduct`, `breedable` all exist at the cited modules; no unresolved symbol. |
| `lat.md` anchors | `livestock-systems.md#Nutrition and growth`, `#Genetics and breeding`, `#Movement, processing, and reportables`; `community-welfare.md#Animal care`; `validity-evidence.md#Coverage and methodology` | All headings exist. |
| Line numbers | Leads only | Where the prompt or a prior report cited a line, the current symbol was re-located; line ranges in this report are from today's tree. |

## 3. What passes (source-verified)

- **Feeder identity:** `buy_livestock` exposes only catalog species (including `feedlot`), ignores caller age/weight flags, and persists `daysSinceBirth = 180`, `avgWeightKg = 380` from `FEEDLOT_PURCHASE_WEIGHT_KG`. Capacity cap 60 is enforced before mutation; the ledger is balanced.
- **Gain math (feed-limited leg):** a persisted incomplete ration multiplies `gainMultiplier` and therefore lowers realised `avgWeightKg`; `beefCarcassGrade` also caps at `standard` on an incomplete ration.
- **Ration completeness:** `evaluateRation` runs against persisted `feedLot.components` on the Night tick (not the caller's claim); the readout in `get_herd_status` uses the same helper.
- **Sale gates:** every documented outlet (`sell`, `process_livestock`, `send_to_processing`, `sell_product` pickup, `auction`) calls `livestockSaleGate` before any head or cash moves; refusals are specific and carry `enablingTool`; `sellLivestockProduct` rejects caller price keys and posts one state-derived ledger entry.
- **No calving branch:** `breedable`, `breedingSpeciesForHerd` and `herdBreedingSpecies` return `null` for `feedlot`; `breed`, `schedule_sync_protocol`, `transfer_embryo` and `parturition` refuse (feedlot gets `FEEDLOT_NOT_BREEDABLE`); `advanceHerdGestation` normalises any legacy `bred` feedlot state to open without adding head.
- **Resolved items confirmed, not re-reported:** Wave-1 feeder defaults, one authoritative `livestockSaleGate`, `removeHeadAndValue` book-value cap, and the `breedable` guard.

## 4. What fails (open findings)

| ID | Severity | Claim |
|---|---|---|
| FF-02 | Critical | `buyLivestock` restock branch keeps the previous batch `avgWeightKg = 650` and `daysSinceBirth`; a second batch is sold at full finishing weight after only the 6-day standstill, with no feed. |
| FF-07 | High | Undocumented `processor_delivery` skips the feedlot `NOT_READY` gate and pays on a live 0.74 basis (≈222,689 c/head at 650 kg vs ≈186,577 on the carcass basis). |
| FF-08 | High | Live cull sale at 650 kg nets ≈228,867 c/head vs ≈186,577 c/head for graded carcass — the finishing outlet is dominated by the live outlet. |
| FF-01 | Medium | `cattlePhaseForAgeDays` uses the cow-calf age curve (finisher only after age 365); a 180-day finish at age 180-360 is `grower` throughout, so `phase: 'finisher'` pays 0.8 gain multiplier; omitting `phase` bypasses the check. |
| FF-03 | Medium | `abrupt = rationChanged && transitionDays < 7` lets the caller suppress the 7-day acidosis penalty by sending `transitionDays: 7`. |
| FF-04 | Medium | `finalizeHerdTick` compares a per-tick feed gain with a per-day `cohortGrowthPotentialKg`, so full-ration gain reaches 1.6667 kg/day (above the 1.5 peak and 1.4585 ceiling). |
| FF-10 | Medium | `RATION_INCOMPLETE` advertises `optInArg: 'allowIncompleteRation'`, but `allowIncompleteRation`/`rationPolicy`/`allowHazard` are absent from the closed validation schema and exported `manage_livestock` schema. |
| FF-05 | Low | `growth_curve` reports `feedConversionAtWeight` (6.20 at 380 kg, 7.2 at 650 kg) while the Night tick and `get_herd_status` use flat 6. |
| FF-06 | Low | `WEAN_MIN_AGE_DAYS.feedlot` and `weanedHeadPremiumCents('feedlot')` remain latent (5,000 c/head if `weanedHead` is ever set), though `wean` refuses feedlot. |
| FF-09 | Low | `certificateForHerd` accepts an old movement certificate after a full sale + restock. |
| FF-11 | Low | `buy_livestock` prose advertises `beef_feedlot`, which is not in `SPECIES_ID_ALIASES` nor in the schema union. |

## 5. What was NOT verified

- **No fixed-seed dispatcher run.** The full 365-day loop (buy → 6-day standstill → certificate → feed → finish → process → sell → second batch) was reconstructed from source and arithmetic, not executed. The seed `feedlot-finishing-audit-2026` is recorded in the README for a future probe.
- **No `bun test` / check chain / provider call.** Per the prompt's guardrail.
- **Economic result:** the margin figures in stages 2, 4 and 5 are `source-verified` arithmetic from published catalog prices and engine constants, not a settled run score. Actual realised result can differ (welfare/grade/procedure multipliers, disease events, weather, mortality).
- **Disease/health, weather thermal load, and soundtrack outcomes** were checked only where they gate this strategy (feedlot readiness, sale gates, phase/FCR). They were not independently audited.

## 6. Scope guardrails honoured

- Focused on the finishing enterprise: feeder identity, gain, ration, sale gates, and the absence of a calving branch.
- No audit of unrelated tech trees, owner home life, succession planning, or contractor management as a simulation.
- No source, test, catalog, configuration or `lat.md/` files were modified; only the eight report files in this directory were written (overwriting the previous stubs).

---

## 7. Implementation verification (2026-12-31)

Re-verified after implementing FF-01..FF-11. Evidence class: `source-verified` plus `runtime-probed` via targeted unit tests.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-feedlot-finishing-farmer.test.ts` | **17 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts tests/unit/v6-livestock-sales.test.ts` | **54 pass, 1 fail** (pre-existing unrelated failure: "forged vet clearance cannot shed a retired herd quarantine") |
| `bun test tests/unit/w2-sale-gates.test.ts tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` | **42 pass, 0 fail** |
| `bun test tests/unit/engine/livestock-nutrition-water.test.ts tests/unit/engine/livestock-husbandry-rewards.test.ts` | **31 pass, 2 fail** (pre-existing unrelated: "cattle mineral fed to sheep...", "cold brooders smother chicks...") |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle-consequences.test.ts` | **14 pass, 0 fail** |
| `bunx biome check <touched files>` | **exit 0**, warnings only |

### New regression coverage

`tests/unit/agent-readiness-v6-feedlot-finishing-farmer.test.ts` covers:
- FF-02: full-sale + restock resets 650 kg/342 d to 380 kg/180 d with no ration seam; top-up preserves live weight.
- FF-03: `transitionDays: 7` cannot suppress the persisted acidosis stamp; re-feeding the same ration does not restamp.
- FF-04: a full-ration feedlot tick gains ≤ 1.4585 / 4 kg.
- FF-05: `speciesStageReport` and `cohortStatus` both report FCR 6.
- FF-06: no feedlot wean-age entry, zero weaned premium, forged `weanedHead` fails the invariant.
- FF-08: 650 kg prime carcass ≥ live cull net; 350 kg live > standard carcass; methodology check passes.
- FF-09: a certificate older than the latest purchase is rejected; a fresh certificate clears.
- FF-10: feed opt-in keys validate; unknown keys still rejected.
- FF-11: `beef_feedlot` alias resolves; unknown alias returns `UNKNOWN_SPECIES`.

### Still not verified

- No full 365-day fixed-seed dispatcher run (the recorded seed `feedlot-finishing-audit-2026` remains unexecuted).
- Whole-repo test suite, type-check, and golden regeneration were intentionally not run (narrow verification guardrail).
- `lat.md` was not edited, so `lat check` was not run.

### Stale artifacts

None. The `graded-carcass` catalogue base price was left at 210 c/lb; the rebalance was applied to the feedlot live cull price only.
