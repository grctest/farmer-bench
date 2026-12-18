# Agent readiness audit — The root-crop storage specialist (potatoes and sugar beets)

## Audit header

| Field | Value |
|---|---|
| Persona | AI agent running a potato + sugar-beet root-crop enterprise through a full season, curing/storing roots and selling through supported channels |
| Seed | `--seed 1` (fixed illustrative seed recorded per prompt; **no dispatcher probe was run**) |
| Ruleset | `standard` (default opening ruleset; single realism mode, 1 m grid, zones enabled) |
| Opening scenario | Default FarmBench opening farm (starting fields, cash, machinery, no livestock/apiary/processing enterprises) |
| Horizon | 365 days / 1,460 ticks / 4 phases per day; terminal NAV on day 365 |
| Method | **Source-only audit.** Current source and `lat.md/` design docs read first; prior reports used only as historical leads. No tests, no dispatcher probe, no live model/LLM provider. |
| Runtime status | **Runtime behavior not re-probed.** No fixed-seed public-dispatcher probe was authorized or executed. All evidence is static source/symbol evidence or committed-artifact evidence. |
| Scope guardrails | Agentic farming operations and system functionality only. Grain/elevator, livestock, bees and value-added processing are out of scope except where they share storage or sale plumbing. |

## Evidence classes used

- **source-verified** — derived from current source/docs at exact file/symbol/line.
- **committed-artifact** — a dated committed file (catalog JSON, reference artifact), not proof of today's runtime.
- **runtime-probed** — **none in this audit** (no probe authorized).
- **historical** — a prior-report claim, used only as a lead.

## Overall verdict

**Partially functional.**

- **Technical support:** The full root-crop loop is wired end-to-end in current source — harvest mints graded `cwt`/`t` root lots with persisted `storageQuality`; `store_root_crop` creates/funds a root structure, enforces cwt capacity and Night `advanceStoredCropQuality` ages rot, sucrose/tare and shrink; `sell_spot` prices graded persisted lots in the evening and posts cash; NAV/invariants/observation consume persisted lot truth. However, material gaps remain — most importantly, the provider-facing schema for `store_root_crop` omits every root storage-quality argument it advertises, and the dispatcher rejects those arguments before the handler runs. No Critical (money-mint / harness-crash) finding reproduces; the previously reported F24-01 free-protection exploit is **Resolved** in current source.
- **Economic result:** **Not verifiable** from a source-only audit. Source-derived arithmetic shows a plausible positive-margin path (catalog potato 1,200¢/cwt and sugar beet 4,800¢/t against published yield ceilings), but no runtime run was executed, and the committed reference evidence records all seeds as unprofitable. Generic reference profitability does not establish persona profitability.

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | F24-02 |
| Medium | 9 | F24-03, F24-04, F24-05, F24-06, F24-07, F24-08, F24-09, F24-10, F24-17 |
| Low | 9 | F24-11, F24-12, F24-13, F24-14, F24-15, F24-16, F24-18, F24-19, F24-20 |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked findings, exact fixes and regression scenarios, including the **Resolved since prior audit** section (F24-01).

## Documents

| Stage | File | Gate focus |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Read tools, windows, root price units, rotation, storage prerequisites |
| 2. Acquisition and planting | [02-acquisition-and-planting.md](02-acquisition-and-planting.md) | `order_input`, `plant_field`, catalog seed IDs, rotation spacing, work orders |
| 3. Tending | [03-tending.md](03-tending.md) | Scout/spray/fertilise/irrigate, label/REI/buffer, blight, work windows |
| 4. Harvest | [04-harvest.md](04-harvest.md) | Root quality → graded lot, units, tare, damage, `storageQuality` |
| 5. Cure and store | [05-cure-and-store.md](05-cure-and-store.md) | `build_root_storage`, `store_root_crop`, cwt capacity, Night decay, grain-only separation |
| 6. Sale | [06-sale.md](06-sale.md) | `sell_spot`, direct/specialty, grade/quality pricing, gates, cash posting |
| 7. Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Reconciliation, long storage, downgrade, second cycle, NAV durability |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) | Ranked defects, exact fixes, regression scenarios, resolved items |
| Verification | [verification.md](verification.md) | What was verified, how, and what was explicitly not claimed |
