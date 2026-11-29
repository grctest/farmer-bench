# Stage 8 — Interaction with the enterprise it serves (auto scraper, rerun3)

Verified current: a control Night with no asset/power/input leaves state unchanged; with manure on target herds the scraper's persisted delta (manure ×0.6) is consumed by downstream manure/housing reads; an unpowered scraper emits a power notice. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-asset/no-power unchanged | `automation.ts` advisory/power branches | source-verified | pass |
| Persisted delta consumed | `autoScraping` ×0.6 on `herd.manureKg`; housing/manure reads | source-verified | pass |
| Failed/unpowered not silent | `power_unavailable`/`no_execution_seam` notices | source-verified | pass |

## Full trace

- **Tool/action:** Night execution; downstream manure/housing reads.
- **Handler:** reduces accumulated manure on scoped herds only; bounded at 0.
- **Observation:** scraping/power notice with enabling tool.

## Findings / now-fixed

- No current finding at this stage.
