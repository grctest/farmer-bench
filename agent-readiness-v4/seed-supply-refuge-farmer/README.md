# Seed-supply and refuge farmer — agentic readiness audit (v4)

## Scope

Can an AI agent run a never-short seed-procurement strategy end to end through the public tool surface over a 365-day season? The edge under test is supply security — early orders with deposits, refuge attestations, buffer stock inside caps, and rerouting around supplier shocks and strikes — not variety genetics, grain marketing, or livestock. Household/succession life, variety agronomics, fertility, fuel, and marketing are out of scope except where a seed decision directly changes them.

This is a current-state re-analysis of prompt 64. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/seed-supply-refuge-farmer/` is the sole prior audit. Its eight findings were all marked NEW. CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted to learn which post-v3 fixes landed; every finding was then re-derived against the current source tree.

## Method

1. Read the prompt in full (stages, §4 symbols, deliverables), the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified every v3 finding against current source by opening the cited `src/...` file and confirming the symbol/line. Citations use current line numbers; note that `buildObservation` has since been split into `src/farmbench/engine/observe-views.ts` and the markets registry was reordered (`get_input_market` is now at `markets.ts:1208`, not `:1620`).
3. Light fixed-seed probes (`createRun({seed:'1'})` → `createSession` → `invokeTool`) run under `/tmp/opencode` with `./node_modules/.bin/bun`: opening `get_herd_status`, `get_input_market`, adult purchase, `end_phase`, and `schedule_sync_protocol`. Probes confirmed that `get_input_market` still returns caller-echo values (`{available:50, discountCents:250}` for caller-supplied args). Where no probe was run, findings are marked "source-verified, runtime not re-probed". No live model provider was used.

## Fresh bottom line

**No post-v3 fix touched this scenario.** All eight v3 findings remain open; none is FIXED, REGRESSED, or NEW beyond v3. The mechanical plumbing still works (deposit, partial fill via `supplierStockUnits`, forward ETA in `pendingInputs`, refuge-shortfall notice, saved-seed licence block and `relicense_seed`), but the strategic edge is still inert:

- `plant_field` still falls back to a synthetic provisional seed cost when the agent holds no matching seed, so early buying is optional rather than necessary (F-01).
- No seed-category shock, supplier strike/shock flag, or seed price index exists, so shocks/strikes/macro pricing cannot reach a seed order (F-02, open by data).
- The spurious `INPUT_ETA_REVISED` notice guard (`rationingPct > 0`) still fires on every unshocked order (F-03).
- A zero-acre refuge attestation still throws `RangeError` unvalidated and is classified `HARNESS_ERROR` (F-04); the refuge gate is still waived when no refuge record exists and no programme requires a refuge document (F-05).
- `get_input_market` is still a caller-argument calculator with no supplier state (F-06) — re-confirmed by probe.
- Seed prices are still a 1-cent provisional floor and `INPUT_STOCK_CAPS.seed` cannot bind routine orders (F-07, open by calibration).

Net: procurement is bookkeeping-live but economically cosmetic. No locally implementable item requires external model data except F-02 and F-07 (catalog/calibration).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | High | still-open | Seed shortage never blocks/queues planting; provisional cash cost substitutes for real seed. |
| F-02 | High | still-open (open by data) | No seed shock, strike flag, price index, or substitute can reach a seed order. |
| F-03 | Medium | still-open | `INPUT_ETA_REVISED` emitted on every unshocked order (`rationingPct > 0` always true). |
| F-04 | Medium | still-open | Zero-acre refuge attestation throws `RangeError` → `HARNESS_ERROR`, not `VALIDATION_ERROR`. |
| F-05 | Medium | still-open | Refuge gate waived at audit when no refuge record; no programme requires a refuge document. |
| F-06 | Medium | still-open | `get_input_market` echoes caller args; no supplier state, cap, lead time, or shock exposure. |
| F-07 | Medium | still-open (open by calibration) | 1-cent provisional seed prices; `INPUT_STOCK_CAPS.seed` cannot bind real orders. |
| F-08 | Low | still-open (verified working) | Deposit, partial fill, forward ETA, `pendingInputs`, refuge notice, licence block, relicense all functional. |

## Document map

- `stage-1-orientation.md` — stock, orders, supplier state, shortage visibility.
- `stage-2-ordering.md` — deposits, fill quantities, macro pricing, delivery timing.
- `stage-3-refuge.md` — order-time share and audit-time compliance.
- `stage-4-shocks.md` — supplier shocks, strikes, rationing, rerouting.
- `stage-5-caps.md` — stock caps and buffer strategy.
- `stage-6-stewardship.md` — saved-trait-seed block and recovery.
- `stage-7-profit.md` — whether a seed-1 year rewards early compliant supply.
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, and v3 closure list.

## Severity legend

- **High** — breaks the premise (supply security not required or not actually tested).
- **Medium** — designed mechanic reachable but mis-wired, unobservable, or uncalibrated.
- **Low** — cosmetic, advisory, or a verified-working item recorded for completeness.
- **Status** — `still-open` = confirmed current; `FIXED` = prior finding closed by an applied post-v3 fix; `NEW`/`REGRESSED` = surfaced or worsened in v4.
