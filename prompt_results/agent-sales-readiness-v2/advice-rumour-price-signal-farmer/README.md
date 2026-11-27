# Advice-rumour-price-signal farmer — agentic readiness audit (v2)

**Verdict: Not ready.** The information layer is genuinely live — paid advice reads mutate cash and tighten noise, rumours are seeded on a live tool, and source-quality helpers were wired since v1 — but **the single most important gap is that no advice or rumour signal ever reaches a sale, reservation price or timing rule**. Accuracy, bias and lag change the text the agent reads and nothing it executes, so the persona's entire edge is cosmetic.

**Lens:** noisy advice and rumours with published accuracy/bias/lag should improve sale timing; one 365-day, fixed-seed, public-tool-surface season. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and [[lat.md/information-programs#Advice and rumours]], [[lat.md/events-markets#Markets and prices]], [[lat.md/community-welfare]], [[lat.md/tool-catalog#Info, compliance, and systems]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/validity#Calibration and performance]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Opened every section-4 symbol in current source: `PUBLISHED_ADVICE_SOURCES`, `adviceObservation`, `RUMOUR_RELIABILITY`, `seededBriefingRumours`, `infoAdviceToolEntries`, `infoValueToolEntries`, `buildObservation`, fallbacks; traced all callers across `src/` and `tests/`, registry routes, settlement and nightly price wiring.
- One fixed-seed `--seed 1` probe was attempted with every available bun binary; all failed with `EIO reading ...` / `Input/output error` / missing paths. Direct source reads intermittently raised EIO and were retried. No probe result was fabricated; profit evidence rests on `docs/reference/scripted-year-baseline.json`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Advice sources are discoverable via `get_advice`; generic observation has no signal slice or rumours. |
| 2. Source table | [stage-2-source-table.md](stage-2-source-table.md) | `PUBLISHED_ADVICE_SOURCES` carries real accuracy/bias/lag/cost and now drives fidelity. |
| 3. Advice observation | [stage-3-advice-observation.md](stage-3-advice-observation.md) | Seeded noisy signal with truth stripped and a real ledger charge; lag only backdates/widens. |
| 4. Rumour reliability | [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md) | Bands are published and applied; rumours reach only `get_observation`, not `buildObservation`. |
| 5. Tool exposure | [stage-5-tool-exposure.md](stage-5-tool-exposure.md) | Both info tool groups are registered; information-value tools remain descriptive-only. |
| 6. Signal-to-sale | [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md) | **No stored signal and no sale handler reads one**; the core loop is absent. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine quotes win on sales; fallback schema still advertises rejected `priceCents`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No advice-led baseline or counterfactual; no accuracy calibration band. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 ranked, including verified mechanics and the EIO probe limitation. |

## Cross-cutting facts

- `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:48-129`) publishes accuracy, bias, lag, cost and `sellsRecommendation` for eight sources; `adviceSource` looks them up (`:132-140`). The comment still labels the values "provisional and unverified" (`:41-46`).
- `adviceObservation` (`:297-328`) applies bias and `(1 − accuracy)` noise and publishes a coarse error band but never the hidden truth (`:265-287`). Its live caller is `get_advice` (`src/farmbench/tools/registry/info-advice.ts:204`), which charges `professional_fees`/`cash` (`:205-224`) and strips truth from the response (`:254-271`).
- Source quality is **now live**: `adviceQualityMultiplier` (`:350-358`, calling `adviceBiasScore` `:331-336` and `adviceConflictDiscount` `:339-342`) is folded into the fidelity multiplier at `src/farmbench/tools/registry/info-advice.ts:143`; held knowledge flags tighten it via `adjustedRiskRate` (`info-network.ts:505-516`, called at `info-advice.ts:183`). [[lat.md/information-programs#Advice and rumours]]
- `RUMOUR_RELIABILITY` (`info-network.ts:161-169`) and `seededBriefingRumours` (`:249-263`, `advice` stream) are live; the only caller is `get_observation` (`src/farmbench/tools/registry/observe.ts:275`) — `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no `rumours` field.
- Both tool groups are registered: `infoAdviceToolEntries` (`src/farmbench/tools/registry/info-advice.ts:44`) at `src/farmbench/tools/registry.ts:122`; `infoValueToolEntries` (`src/farmbench/tools/registry/info-value.ts:34`) at `registry.ts:124`. `get_value_of_information` self-describes as "descriptive only" (`info-value.ts:68-73`).
- No signal storage or consumer: retry-verified scans find no `lastPriceSignal`/`priceSignal` field and no sale handler reading advice/rumour state. Sale pricing is engine-derived (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-160`, `src/farmbench/engine/market-sale-paths.ts:101-153`).
- Reference: `docs/reference/scripted-year-baseline.json:16-44` (seed 1 −470,673¢; seeds 2/3 profitable); `mechanicScenarios` (`:47-336`) contain no advice/rumour scenario. [[lat.md/validity-evidence#Baselines]]
