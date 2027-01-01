# 63 — The flower-grade-premium farmer (audit)

Lens: **`florist_a` / `florist_b` / `florist_c` / `cull` haircuts come from the lot, interact with buyer standing, and cannot be regraded by a caller at sale time.**

## Verdict

**Implemented and verified (2026-12-31): every finding in this report is closed.**

All twelve findings (H1, H2, M1–M5, L1–L4) are now implemented and verified or resolved
by an explicit documented contract. The canonical florist ladder
(`0 / 0.08 / 0.22 / 0.65`), state-stamped lot grade, the `florist_direct` 18%
standing-scaled premium, the `cull` outlet `flower_cull`, the unified
`settle_florist_demand` settlement, and the no-regrade settlement all work end-to-end
through the public tool surface. A cull flower lot clears through `flower_cull`
(159 c/bunch), the wrong-channel refusal leaves state untouched and names the cull
outlet, and `get_quality_schedule` now publishes the combined grade×standing bunch
quote before sale. The caller-attestation boundary (ignore-and-echo on permissive sale
outlets, `VALIDATION_ERROR` on closed schemas) and the premium-channel
cost-basis exemption are documented design decisions. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

Original audit verdict (2026-12-30, retained for history): *works with one high-severity
defect and several medium gaps* — H1, H2, M1–M5, L1–L4 were recorded then; all are now
closed.

## Stage index

| # | Stage | Doc | Status |
|---|-------|-----|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works (bunch lots point at `sell_direct`; combined quote exposed) |
| 2 | Grade truth from lot | [stage-2-grade-truth-from-lot.md](stage-2-grade-truth-from-lot.md) | works |
| 3 | Published haircut table | [stage-3-published-haircut-table.md](stage-3-published-haircut-table.md) | works (cull clears on `flower_cull`) |
| 4 | Standing interaction | [stage-4-standing-interaction.md](stage-4-standing-interaction.md) | works on `sell_direct` and `settle_florist_demand` |
| 5 | No regrading by caller | [stage-5-no-regrading-by-caller.md](stage-5-no-regrading-by-caller.md) | works (caller keys ignored-and-echoed; closed schema rejects) |
| 6 | Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | works (premium exemption documented) |
| 7 | Tool and catalog wiring | [stage-7-tool-and-catalog-wiring.md](stage-7-tool-and-catalog-wiring.md) | works |
| 8 | Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | works (day-1 dispatcher evidence; 365-day season not run) |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.
- [verification.md](verification.md) — probe commands, seeds and raw observations.
- [probes/](probes/) — reproduccible dispatcher probes (`probe-flower-grade-premium.ts`,
  `probe-flower-grade-edges.ts`) and their seed-1/seed-2 outputs.

## Fixed-seed probe summary (seed 1; seed 2 direction identical)

| Probe | Result |
|-------|--------|
| `get_quality_schedule` crop=cut_flowers | `florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65`; default 0 |
| `get_market_channels` florist_direct | headline 18%, effective 9% at standing 50, accepted `[florist_a,florist_b,florist_c]`, unit bunch, cap 2400 |
| `sell_direct` 100×florist_a | 709 c/bunch, revenue 70900, labour 6000, **cash Δ +64900** |
| `sell_direct` 100×florist_b | 652 c/bunch, revenue 65200, **cash Δ +59200** |
| `sell_direct` 100×florist_c | 554 c/bunch, revenue 55400, **cash Δ +49400** |
| forged `grade:florist_a, premiumCents` on florist_c | `OK`, sold at stored `florist_c` 553, `ignoredArgs:[grade,premiumCents]` |
| forged `priceCentsPerUnit:99999, gradeId` | `VALIDATION_ERROR`, cash Δ 0, standing unchanged |
| cull lot → `flower_cull` | `UNSOUND_LOT` (`sample_lot`); `sample_lot` → `UNKNOWN_PROGRAMME`; retry still `UNSOUND_LOT` |
| cull lot → `florist_direct` | `UNACCEPTED_GRADE`, 10 bunches disposed, **cash Δ −250**, no enabling tool |
| `settle_florist_demand` 50×stored florist_c | 507 c/bunch (=650×0.78), no standing/premium, no standing update |
| high book (5000) vs low book (10) florist_b | 656 vs 657 c/bunch (booked value never reduces) |
| `sell_direct` again after standing history | 712 c/bunch at standing 53 (up from 709 at 50) |

## Scope

Docs read: `README.md`, `lat.md/flowers.md`, `lat.md/enterprise-economics.md`,
`lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`,
`lat.md/catalog-domains.md`. Code inspected: `flower-contract.ts`, `flower-quality.ts`,
`flower-enterprise.ts`, `grade-discounts.ts`, `market-sale-paths.ts`,
`direct-channels.ts`, `buyer-standing.ts`, `apiary-quality.ts`, `markets.ts`,
`crop-quality.ts`, `crop-completion.ts`, `food-safety.ts`, `observe.ts`,
`observe-views.ts`, `market-channels.ts`, `markets-specialty.ts`, `quotes.ts`,
`diversification.ts`, `markets.json`.

Blockers: a full 365-day tick loop was not run within the probe budget (see
`stage-8-settlement-and-evidence.md`); evidence is a day-1 dispatcher run on a real
run state with state-derived lots and existing night-decay tests.

## Post-implementation probe summary (seed 1; seed 2 direction identical)

Re-run after the fixes (2026-12-31); the original audit outputs above are retained.

| Probe | Result |
|-------|--------|
| `get_quality_schedule` crop=cut_flowers (+ `lotId`) | ladder `florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65`; `flowerQuote.netQuoteCentsPerUnit 553` for `FL-C`; `enablingTool: sell_direct` |
| `get_market_channels` florist_direct | headline 18%, effective 9% at standing 50, accepted `[florist_a,florist_b,florist_c]`, unit bunch, cap 2400 |
| `sell_direct` 100×florist_a / b / c | 709 / 654 / 556 c/bunch; standing 50→52→54→56; cash Δ +64900 / +59400 / +49600 |
| forged `grade`/`premiumCents` on stored `florist_c` | `OK` at stored `florist_c` 553, `ignoredArgs` echoes caller keys |
| `settle_florist_demand` 50×stored `florist_c` | `revenueCents 27650` (553 c/bunch), labour 3000, standing 50→52; caller keys rejected with `VALIDATION_ERROR` |
| cull lot → `flower_cull` | `OK` 159 c/bunch, `revenueCents 1590`, `grade cull` |
| cull lot → `florist_direct` | `UNACCEPTED_GRADE`, cash Δ 0, lot intact (100 bunches), `suggestedChannel: flower_cull` |
| `get_observation` saleable lot | `enablingTool: sell_direct`, `saleChannel: florist_direct`, `netQuoteCentsPerUnit` published |
