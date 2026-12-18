# Verification ledger

Every material claim in this audit was checked against current source or a
committed artifact. **No runtime probe was run** (operator constraint): no
`bun test`, no full check chain, no live model provider, no dispatcher probe.
Runtime behavior is marked **not re-probed** throughout.

## Fixed evidence parameters

| Parameter | Value |
|---|---|
| Seed (labels the reasoning only; not executed) | `market-analyst-reaudit-2026-12` |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, lines 232-233) |
| Opening scenario | Default home-place farm: 40-acre `F-001`, 10,000,000c cash, 5,000,000c operating line (`src/farmbench/engine/scenario.ts` lines 82-83, 708-710, 772-815) |
| Horizon | 365 days / 1,460 ticks |
| Repository revision | Not recorded: git metadata is unreadable (`dubious ownership`) and changing global git configuration is outside the allowed write set |

## Verification matrix

| Claim | Evidence class | Anchor | Runtime status |
|---|---|---|---|
| `market_analyst` row: accuracy 0.60, bias 0.10, 50,000c, lag 1, 0.25h, no conflict | source-verified | `src/farmbench/engine/info-network.ts` lines 113-121 | Not re-probed |
| One `get_advice` registration, phase `*`, domain `observe` | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 235-242; `registry.ts` lines 144, 222 | Not re-probed |
| Provider schema closed and admits the handler keys | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 247-271 | Not re-probed |
| No availability gate | source-verified | `src/farmbench/tools/registry.ts` lines 1053-1088 | Not re-probed |
| Fee posted once as `professional_fees`/`cash` | source-verified | `info-advice.ts` lines 628-647; `ledger.ts` lines 117, 150, 418 | Not re-probed |
| Cash equals ledger balance | source-verified | `src/farmbench/engine/state/invariants.ts` lines 247-251 | Not re-probed |
| NAV moves with cash (no advice asset) | source-verified | `src/farmbench/engine/scoring.ts` lines 839, 1032, 1291-1367 | Not re-probed |
| Pending -> Night delivery -> delivered signal | source-verified | `finance-system.ts` line 185; `market-advice.ts` lines 355-482 | Not re-probed (committed test MA-02 covers it) |
| Price signal -> `sell_spot` bounded +/-1% | source-verified | `markets-tool-sell-spot.ts` lines 154-193, 701-719; `market-advice.ts` lines 65, 521-555 | Not re-probed |
| Basis signal -> basis contract | source-verified | `markets.ts` lines 523-586, 622-626; `marketing-contracts.ts` lines 726-829 | Not re-probed (committed test) |
| HTA signal -> `price_hta` | source-verified | `marketing-contracts.ts#priceHtaContract` lines 726-829 | Not re-probed (committed test) |
| Options/supply shock/yield/buyer reputation have no consumer | source-verified | `market-advice.ts` lines 271-303; grep `signalRef` under `src/farmbench/tools` | Not re-probed |
| Multi-crop same-day request ids collide | source-verified | `market-advice.ts` lines 144-150, 330-343; `invariants-extra.ts` lines 1491-1492 | Not re-probed |
| Owner-hours seam never resets | source-verified | `labor-system.ts` lines 381-425; `market-advice.ts` lines 165-169 | Not re-probed |
| Pending/keys capped at 24 and sliced | source-verified | `info-advice.ts` lines 707-722; `market-advice.ts` lines 53-55 | Not re-probed |
| Subscription waives fee, reduces lag, improves fidelity | source-verified | `info-subscriptions.ts` lines 32-45, 176-208 | Not re-probed |
| Advice is standing-neutral | source-verified | `info-advice.ts` lines 339, 746; `market-advice.ts` lines 97-98, 411 | Not re-probed |
| Buyer-reputation guidance is grounded in persisted standing | source-verified | `market-advice.ts` lines 293-303; `reputation.ts` lines 89-100, 460-490 | Not re-probed |
| Accuracy/bias calibration bands are low-confidence and blocked on operator data | committed-artifact | `src/farmbench/validity/calibration.ts` lines 311-331, 1024-1048; `src/farmbench/catalog/source-register.ts` lines 1440-1455, 1625-1629 | n/a |
| No committed reference artifact exercises the analyst | committed-artifact | `docs/reference/scripted-year-baseline.json` (grep: no `market_analyst`) | n/a |

## Re-derived arithmetic (source constants, seed not executed)

Let `n` be the normalized noise uniform in `[-1, 1]`, fidelity
`f = quality x (1 + lag x 0.15)`, and `value/truth = 1 + bias + (1 - accuracy) x n x f / quality`... simplified with `f_quality = accuracy - bias`:

| Source | quality = acc-bias | noise range (lag 1) | drift = bias + (1-acc) x n x (1+lag x 0.15) | P(+cap) | P(-floor) | E |
|---|---|---|---|---|---|---|
| market_analyst 0.60/0.10 | 0.50 | +/-0.575 | 0.10 + 0.40n | 69.6% | 26.1% | +0.435% |
| neighbour 0.55/0.08 | 0.47 | +/-0.5405 | 0.08 + 0.45n | 64.4% | 31.5% | +0.329% |
| vet 0.90/0.04 | 0.86 | +/-0.989 | 0.04 + 0.10n | 65.2% | 24.7% | +0.405% |

(`P` computed against the +/-1% clamp, `cap = 0.01`; middle-band contribution is
~0.0001.) These are source-derived arithmetic, not runtime measurements.

## Prior claims re-checked (historical -> current)

| Prior claim | Current status | Evidence |
|---|---|---|
| Missing `sourceId` alias | Resolved | `info-advice.ts` lines 247-276 |
| Absent rejection codes | Resolved | `tool-codes.ts` lines 396, 427, 588, 605 |
| Zero-cost cash gate | Resolved | `info-advice.ts` lines 488-498; midfixes test |
| Idempotency | Resolved for the same day/subject (but MA-103 eviction) | `market-advice.ts` lines 153-162 |
| Night delivery / persisted delivered signal | Resolved | `finance-system.ts` line 185; `market-advice.ts` lines 355-482 |
| "basis/HTA/options/supply-shock/buyer-reputation cannot change any settlement" | Partly superseded: basis and HTA now change contracts; options, supply shock, yield and buyer reputation still cannot | `markets.ts` lines 523-586; `marketing-contracts.ts` lines 726-829; MA-104 |
| Subject-blind advice identity | Still present | MA-101 |
| Owner-hours ratchet | Still present | MA-102 |
| Queue eviction / key desync | Still present | MA-103 |

## What would upgrade this audit from source-only to runtime evidence

An operator who authorizes a fixed-seed dispatcher probe could run these with
seed `market-analyst-reaudit-2026-12`:

1. **Fee and lag:** buy `market_analyst/price` on day 10, assert one 50,000c
   posting, `pendingAdviceRequests.length === 1`, and no signal before the Night
   of day 11.
2. **Multi-crop identity (MA-101):** buy `price` for corn and soybean on the same
   day; expected today: the second call is rejected with
   `VALIDATION_ERROR/INVARIANT_VIOLATION`; expected after the fix: two signals.
3. **Owner-hours reset (MA-102):** buy on day 10 and day 11; expected after the
   fix: both succeed and the day-11 pre-read counter is 0.25, not 0.50.
4. **Queue capacity (MA-103):** stage 24 pending reads, then a 25th; expected
   today: the oldest is dropped; expected after the fix: `ADVICE_QUEUE_FULL`
   with no posting.
5. **Sale bridge:** deliver a price signal, sell with and without `signalRef`
   on the same lot/price, assert the settled delta is within +/-1% and the
   ledger memo names the signal.
6. **365-day terminal run:** one fixed-seed season using the analyst; assert
   `completed`, no `harness_error`, and no net cash increase from advice-led
   sales beyond the bounded multiplier plus the posted fee.

None of these was run. The audit therefore proves source-level defects and
impossibilities only, and does not claim runtime success.
