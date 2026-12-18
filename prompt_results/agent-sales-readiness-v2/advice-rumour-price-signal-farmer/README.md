# Advice- and rumour-led price signal — agent sales readiness audit

Lens: noisy advice and rumours that publish accuracy, bias and lag should improve
sale timing. Persona: an AI agent playing one fixed-seed 365-day season through
the public tool surface (seed `1`, no live model provider). This is a re-run of
the `agent-sales-readiness-v2` scenario; every file in this folder was
regenerated.

**Verdict: READY-WITH-GAPS.** The paid-advice path is real and settles cash: a
seed-1 dispatcher probe bought a `market_analyst` price read on day 1, saw it
delivered on day 2, attached its `signalRef` to a `sell_spot` on day 3, and the
sale posted with `advicePriceMultiplier: 0.9924` inside the published 100 bps cap.
But the persona's premise is not delivered: the quality multiplier is applied
backwards, the sale multiplier rewards source *bias* rather than accuracy,
rumour price claims have no consumer, and two documented signal rails cannot be
reached from the provider schema.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_advice` lists all eight sources with accuracy, bias, lag and cost; passive observation omits them until an info seam exists. |
| 2 | Source table | [02-source-table.md](02-source-table.md) | Real values, all provisional; accuracy is documented as directional probability but implemented only as a noise spread. |
| 3 | Advice observation | [03-advice-observation.md](03-advice-observation.md) | Seeded noise, bias and staleness are applied; the quality multiplier is inverted. |
| 4 | Rumour reliability | [04-rumour-reliability.md](04-rumour-reliability.md) | Seven bands are applied and the price claim hit rate is 0.446 against 0.45; the claim drives no decision. |
| 5 | Tool exposure | [05-tool-exposure.md](05-tool-exposure.md) | Advice tools are registered and reachable; HTA and weather signal arguments are not advertised. |
| 6 | Signal-to-sale | [06-signal-to-sale.md](06-signal-to-sale.md) | A fresh price signal moves a real spot sale by at most 1%; it is a biased mark, not a timing forecast. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Caller prices are rejected and persisted signal references are the only input; the engine quote settles. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | The edge lands only in cash, bounded at 1% per sale; the only year-scale persona evidence is a market-price proxy lens. |

Full severity-ranked list: [findings-and-fixes.md](findings-and-fixes.md).

## Findings at a glance

- **High:** paid pending advice is silently evicted at the 24-slot cap (F1).
- **High:** advice quality is inverted in the noise/band chain (F2).
- **High:** source bias is rewarded and accuracy is not directional (F3).
- **High:** `price_hta` and work-order signal rails are not exposed (F4).
- **Medium:** delivered signals are not listable (F5); rumour claims are inert
  (F6); reliability copy overstates evidence (F7); the persona's only year-scale
  evidence is a price proxy (F8).
- **Low:** info-value omits the advice portfolio (F9); basis/HTA labelled
  advisory (F10); provisional weather read gates harvest (F11); 16 h vs 12 h
  owner cap (F12); outcome matched by topic only (F13); every rumour attributed
  to one speaker (F14).

## Evidence labels

- **source-verified** — read in this checkout (`src/farmbench/**`, `lat.md/**`).
- **runtime-probed** — executed in this audit on seed `1`: three pure-function
  probes and three dispatcher probes (advice sale, schema reachability, pending
  eviction). No test suite was run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

No full 365-day model or scripted season was executed; the operator prohibited
test runs for compute reasons. Every finding therefore cites a file/symbol pair
with its live-caller chain and, where one was run, a fixed-seed probe.
