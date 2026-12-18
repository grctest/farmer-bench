# Agent readiness: the processing-and-auction-market farmer

Source-verified audit of the cull-and-meat seller's outlet tech tree (carcass processor slots vs. live ring) over a 365-day season through the public tool surface.

## Verdicts

| Lens | Result |
| --- | --- |
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the processor/auction/cull/inventory loop is live end-to-end (real handlers, engine mutations, Night settlement, NAV), but capacity reservation, scheduled-id allocation, gate-consequence persistence and one provider schema are defective. |
| Economic viability | **Not verifiable** — source-only audit. No fixed-seed dispatcher probe was authorized and no tests were run; source arithmetic cannot prove a persona reaches profit. |

## Run / evidence context

- **Ruleset:** `realism_v1`; **livestock detail:** `individual` (`src/farmbench/engine/run-config.ts#resolveRunConfig` lines 233-235, `#resolveLivestockDetail` line 139).
- **Opening scenario:** a working farm with the `livestock` domain present (`hasDomain(state,'livestock')`), which is the prerequisite that exposes `send_to_processing`, `sell_product` and the livestock mutation tools (`src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS`, `#availableToolsForState` lines 1041-1078).
- **Horizon:** 365 crop days × 4 phases = 1,460 ticks; processor pickup defaults to 14 days out.
- **Seed:** none used. No runtime probe and no test were executed. All claims are **source-verified** from current `src/farmbench` and current `lat.md/`; committed artifacts are treated as dated leads only.

## Evidence-class legend

- **source-verified** — derived from current source symbols and their live callers (this audit).
- **committed-artifact** — a checked-in report/manifest; dated lead, not proof of current behavior.
- **runtime-probed** — a fixed-seed dispatcher run. None performed.
- **historical** — a prior audit claim retained only as a probe lead.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Stage 1 — orientation: observation, herd status, processor queue, movement ledger, market rhythm |
| [02-processor-path.md](02-processor-path.md) | Stage 2 — `send_to_processing` and `manage_livestock action=processor_delivery` |
| [03-auction-path.md](03-auction-path.md) | Stage 3 — `manage_livestock action=auction` |
| [04-sale-gates.md](04-sale-gates.md) | Stage 4 — sale gates across every outlet |
| [05-weight-advice.md](05-weight-advice.md) | Stage 5 — `manage_markets action=weight` |
| [06-settlement.md](06-settlement.md) | Stage 6 — receivables, fees, inventory lots, ledger and NAV |
| [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Stage 7 — profit, second cycle, terminal state |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact file/symbol fixes and positive/negative regressions |
| [verification.md](verification.md) | Trace coverage, resolved items, scope and limitations |

## Finding counts

- Critical: 0
- High: 0
- Medium: 5 (PA-02, PA-03, PA-04, PA-05, PA-06)
- Low: 2 (PA-07, PA-08)
- Resolved since prior audit (not open): PA-01 and the two prior processor suspicions.
