# Prompt: The advice-rumour-price-signal farmer

Audit report for `prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md`.
Re-derived from the current source tree and fixed-seed dispatcher probes on 2026-12-28.
Implementation status appended on 2026-12-31: every flagged defect (F1–F5) is now
implemented and verified; the only remaining item is the full 365-day runtime
evidence gap (F6), which is **Blocked** by measured per-day simulation cost in this
environment.

## Verdict

**PASS** — the advice → delivered signal → sale loop is exposed, reachable and
settles a real, bounded cash effect on seed 1, and the delivered signal, its
enabling tool and a delivery alert are now all discoverable from `get_observation`.

- Technical support: `PUBLISHED_ADVICE_SOURCES`, `adviceObservation`, `RUMOUR_RELIABILITY`, `seededBriefingRumours`, `ADVICE_SALE_PRICE_CAP_BPS`, `adviceSaleDecision` and `adviceSalePriceMultiplier` all resolve and have live callers.
- Runtime support: `runtime-probed` on seed 1 through the public dispatcher (`get_observation`, `get_advice`, `get_value_of_information`, `sell_spot`, `advance_one_day`, `end_phase`).
- Economic result: a fresh analyst price signal changed a 1,000 bu corn spot sale from 458 c/bu to 455 c/bu (multiplier 0.9924) and the cash delta by −2,993 c on the same probed state; the effect is real and bounded by the published per-source cap (`adviceSalePriceCapBps`, 100 bps floor / 300 bps ceiling).
- Caller-price protection: a caller-supplied `priceCentsPerUnit` is refused with `INVALID_SALE / CALLER_PRICING_IGNORED` before any state change; stale, unknown and wrong-crop signal references are also refused.
- Defects (all now fixed and verified): (1) `sales.marketing.adviceSignal` is no longer pruned from `get_observation` — `marketing` is in `SALES_SLICE_FLOOR` and compacts to the advice signal under the budget; (2) `coveredBySubscription` now reports true only for a paid covering subscription; (3) a delivered signal now raises `advice:signal_ready:<signalRef>` and is listed in `info.deliveredSignals`; (4) `get_observation.info.adviceSources` now publishes on a fresh run; (5) `rumourTruthRate` is live in `seededPriceRumourClaim` and `lat.md` is accurate.
- Evidence gap (Blocked): a full 365-day season loop was not simulated; a fresh measurement of one `advance_one_day` call took 17,804 ms, so 365 days is ~1.8 h (the committed full-year bench records 2,407,858 ms). The loop was verified over day 1 → day 3 delivery/sale and day 9 expiry instead.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher probes; outputs stored in `probes/` | stages 1–7, stage 8 settlement leg |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-source-table.md](02-source-table.md)
- [03-advice-observation.md](03-advice-observation.md)
- [04-rumour-reliability.md](04-rumour-reliability.md)
- [05-tool-exposure.md](05-tool-exposure.md)
- [06-signal-to-sale.md](06-signal-to-sale.md)
- [07-caller-price-rejection.md](07-caller-price-rejection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed)

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.ts` | 1 | Tool exposure, free source guide, rumour bands, paid price read, dedupe, unknown source, value-of-information | `probes/probe-orientation.seed1.out` |
| `probes/probe-rumour-and-delivery.ts` | 1 | Observation orientation, `info` slice after read, pending/delivered transition, rumour determinism | `probes/probe-rumour-and-delivery.seed1.out` |
| `probes/probe-observation-surface.ts` | 1 | Whether the delivered signal is visible in `get_observation`; unbounded slice size check | `probes/probe-observation-surface.seed1.out` |
| `probes/probe-signal-to-sale.ts` | 1 | Delivery, guided vs control `sell_spot`, caller-price rejection, unknown/wrong-crop/stale signals | `probes/probe-signal-to-sale.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| 1 | Medium | Delivered price signal is pruned from `get_observation`: `sales.marketing` is second in `SALES_SLICE_PRUNE_ORDER` under a 900-char budget (`unboundedSalesJsonChars = 13087`), so the agent cannot see the delivered `adviceSignal` without polling `get_advice {signalRef}` |
| 2 | Low | `coveredBySubscription` reports `true` for any zero-cost source with no active subscription (`coveredBySubscription: advisedVisitCostCents(...) === 0`) |
| 3 | Low | No delivery notice or alert fires when a pending advice request becomes decision-usable; `pendingAdvice` silently disappears and `marketing.adviceSignal` is pruned |
| 4 | Low | A fresh run has no `info` slice (`infoNetwork` undefined), so `adviceSources` is absent from `get_observation` until the first advice read; orientation relies on the free `get_advice` guide |
| 5 | Info | `lat.md` still names `rumourTruthRate` as setting truth frequency, but it is a deprecated alias of `clampRumourDraw` with zero live callers; the live band authority is `RUMOUR_RELIABILITY` |
| 6 | Info | Full 365-day season loop is runtime-blocked in this environment (~18 s/day; committed full-year bench 2,407,858 ms) |

## Method

- Read all non-test `lat.md` docs for the information/advice/market/community slice (`information-programs.md`, `events-markets.md`, `community-welfare.md`, plus `tools.md`, `tool-catalog.md`, `marketing-channels.md`, `tool-plumbing.md`, `state-model.md`, `providers.md`) and `README.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was read.
- Verified every `src/...#symbol` anchor cited in section 4 of the prompt (`verification.md`).
- Ran four fixed-seed dispatcher probes on seed 1; every stage claim marked `runtime-probed` cites a stored output under `probes/`.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.

## Implementation status (2026-12-31)

| # | Severity | Status | Files changed | Verification |
|---|---|---|---|---|
| 1 | Medium | Implemented and verified | `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_FLOOR`, `boundSalesSlices`) | `tests/unit/agent-sales-readiness-v2-advice-rumour-farmer.test.ts`; `probes/probe-observation-surface.ts` (`marketingPresent: true`); `probes/probe-delivery-visibility.ts` |
| 2 | Low | Implemented and verified (already in tree) | `src/farmbench/tools/registry/info-advice.ts` (`coveredBySubscription` via `isSourceCoveredBySubscription`) | `tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` |
| 3 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` (`info.deliveredSignals`), `src/farmbench/engine/observe-alerts.ts` (`advice:signal_ready:<ref>`) | `tests/unit/agent-sales-readiness-v2-advice-rumour-farmer.test.ts`; `probes/probe-delivery-visibility.ts` |
| 4 | Low | Implemented and verified (already in tree) | `src/farmbench/engine/observe.ts` (`infoNetwork ?? { rumours: 0 }`) | `tests/unit/agent-sales-readiness-v2-advice-rumour-farmer.test.ts`; `probes/probe-delivery-visibility.ts` (`FRESH.adviceSourcesCount: 8`) |
| 5 | Info | Implemented and verified (already in tree) | `src/farmbench/engine/info-network.ts` (`rumourTruthRate` live in `seededPriceRumourClaim`), `lat.md/information-programs.md` | `rg -n "rumourTruthRate" src/ lat.md/` shows the live caller and current documentation |
| 6 | Info | **Blocked** (environment runtime) | none (evidence gap, not a code defect) | `advance_one_day` measured 17,804 ms; 365 days ≈ 1.8 h > interactive budget; committed full-year bench 2,407,858 ms |

New probe added: `probes/probe-delivery-visibility.ts` with output
`probes/probe-delivery-visibility.seed1.out`.
