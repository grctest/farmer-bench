# 93 — Minimum-input flower farmer: audit index

**Verdict: Not functional (as specified — lean/absent cooler).** Technical support: **partially supported with a cooler, not supported without one**. Economic viability: **not verifiable** (runtime not re-probed).

The low-input *field* strategy (cheap direct seed, skip plugs/spray/fert, hand cut, sell raw ungraded lots) is source-traced and real. The persona's defining holding strategy (lean or absent cooler) is not: harvest completion, holding, and `sell_direct` all require one fixed-size 400,000¢ cooler. See M93-01.

- Prompt: `prompts/scenario-prompts/93-minimum-input-flower-farmer.md` (full, incl. notes). Claims **source-verified** unless marked; runtime **not re-probed**, no seed executed.
- Docs read (§1): `README.md`, `CHANGELOG.md`, `lat.md/flowers.md` full, focus set via grep/reads (crops, crop-operations, machinery-labor, information-programs, marketing-channels, events-markets, finance, finance-night, tool-*, scheduler, invariants, scoring, catalog-domains). `lat_locate`: no matches (all queries) — direct reads used.

## Resolved (verified — do not re-open)

MI-04 per-cut labour ledger line (`crop-completion.ts:1560-1580` fallback + `labor.ts:228` posting path) · MI-06 `flower_cull` outlet exists · AUD-03 `buyerStandingBlock` pre-pricing · HI-04 flower transplant crops · AUD-02 heat branch exists in current source (prompt note stale, as in 92). The prompt's stale "no flower crop" premise (§4) is false in current source.

## Stages

| # | Stage | Doc | Summary |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Partial — per-seed price hides per-acre cost |
| 2 | Cheap establishment | [02-cheap-establishment.md](02-cheap-establishment.md) | Pass (source) — direct seeding real, plugs optional |
| 3 | No-spray/no-fert tending | [03-no-input-tending.md](03-no-input-tending.md) | Pass (source) — degradation real, modest, resets per cut |
| 4 | Hand cutting | [04-hand-cutting.md](04-hand-cutting.md) | Partial — owner cash labour posts; employed path needs PPE+worker |
| 5 | Lean grading | [05-lean-grading.md](05-lean-grading.md) | Pass — raw lots sell without a line (with cooler) |
| 6 | Frugal holding | [06-frugal-holding.md](06-frugal-holding.md) | **Fail** — no-cooler holding unreachable (M93-01/02) |
| 7 | Low-price sale & margin | [07-low-price-sale.md](07-low-price-sale.md) | Partial — cull/low grades sell; cooler gate binds |
| 8 | Profit & repeatability | [08-profit-repeatability.md](08-profit-repeatability.md) | Partial — budget omits owner labour; econ unverified |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md). Writes confined to this folder only.
