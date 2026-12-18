# Audit: The breeding and genetics farmer (agent-readiness-v6)

## Overall verdict

**Partially functional.**

- **Technical support:** Partial. The engine mechanics for selection-index math, pedigree inbreeding, sync protocols, timed AI, embryo transfer, gestation, parturition genetics, the unified sale gate and the bounded genetics ledger all have live callers and persisted seams. However, the *public provider-facing surface* blocks the core loop: `manage_livestock`'s exported schema omits `herd_id`/`herdId`, `method`, `sireId` and `semenSku`, so a schema-driven agent cannot target a herd or perform AI breeding through the advertised tool. The mate-selection tool is also dead on a fresh farm because caller candidate arrays are quarantined and never evaluated.
- **Economic result:** Not verifiable. No fixed-seed dispatcher probe was run (operator forbids tests and did not authorize a probe). Source-derived arithmetic shows real cost posts (sync 26,000–38,000 cents; embryo transfer 250,000 cents at 50%; AI 1,500–6,000 cents; pregnancy check 1,500 cents) and real settlement paths (dairy EPD yield, auction book-value adjustment, calf-count NAV for opening herds, cull proceeds), but cannot prove that 365-day genetic gain nets a profit for this persona. For the only breedable-herd acquisition path (buying, since the opening herd is a layer flock), the current calving mutation adds head without book value and NAV falls back to raw `valueCents`, so calf-crop genetic gain does not settle into NAV for that herd.

## Scope and evidence conventions

- **Persona:** a herd geneticist running a full 365-day season through the public tool surface; genetic gain is the whole edge (selection index under an inbreeding ceiling, breeding windows, sync/timed AI, embryo transfer, cull-and-replace). Ration formulation, grazing, housing and price strategy are out of scope except where a breeding decision changes them.
- **Seed / ruleset / opening / horizon:** seed is operator-supplied and was not exercised (no probe). Static defaults: `rulesetId: 'realism_v1'` and `livestockDetail: 'individual'` from `src/farmbench/engine/run-config.ts#resolveRunConfig`/`#resolveLivestockDetail`; horizon 365 days (`DAYS_PER_CROP_YEAR`). Reference opening scenario `src/farmbench/engine/scenario.ts#LIVESTOCK` contains only `H-001` (layer, 60 head) and no seeded genetics ledger. A breedable herd therefore requires `buy_livestock`.
- **Evidence labels used:** **source-verified** (derived from current source), **committed-artifact** (dated generated file, e.g. `docs/reference/tools/*.json`), **historical** (prior-report lead in the prompt), **runtime-probed** (none — no probe authorized).
- No `bun test`, full check chain, live model provider, fixed-seed dispatcher probe, or source/test/catalog/config/`lat.md` modification was performed. All findings below are source-verified unless noted.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | BG-C1 |
| High | 4 | BG-H1 (F-BG-09), BG-H2, BG-H3, BG-H4 |
| Medium | 3 | BG-M1, BG-M2, BG-M3 |
| Low | 2 | BG-L1, BG-L2 |

See `findings-and-fixes.md` for exact file/symbol fixes and positive/negative regression scenarios, and `verification.md` for the dispatcher/registry verification and evidence inventory.

## Documents

1. `stage-1-orientation.md` — `get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`.
2. `stage-2-mate-selection.md` — `manage_livestock action=genetics|mating_plan`, `get_genetics`.
3. `stage-3-breeding-windows.md` — `breed method=natural|ai`, `pregnancy_check`, `parturition`.
4. `stage-4-assisted-reproduction.md` — `schedule_sync_protocol`, `transfer_embryo`, timed AI.
5. `stage-5-culling.md` — `sell`/`auction`, `send_to_processing`, processor queues, gate parity.
6. `stage-6-ledger-bounds.md` — `get_genetics` paging, ledger cap, IDs, offspring persistence.
7. `stage-7-profit.md` — costs, calf crop, genetic value, NAV and one-year economics.
8. `findings-and-fixes.md` — ranked findings, exact fixes, regression scenarios, resolved-since-prior-audit.
9. `verification.md` — reality-vs-intent verification and evidence inventory.
