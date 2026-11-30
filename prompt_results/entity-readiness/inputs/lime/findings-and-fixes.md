# Findings and fixes — Lime (renewed analysis, 2026-11-30 current-source trace)

Scope: only Lime. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### F-I5 — Medium — Medium — [Medium] economic viability not established

**Evidence (source-verified).** Purchase price, application cost and the yield/quality channel are source-verified, but no fixed-seed 365-day season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application and harvest and report the input's marginal contribution.

**Regression.** + margin reconciles to the ledger; − omitting the input yields the documented lower sufficiency/quality.

### F-L0 — Medium — Medium — [Medium] "only catalog soil amendment" premise is stale; lime unit unresolved

**Evidence (source-verified).** `soil_amendment.json` lists five products (`lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment`), so the prompt premise is false in current source. `soil_amendment.json#lime` publishes `base_price.amount_cents = 3500`, `unit = 't'` with the note "The source writes t; its intended ton conversion is unresolved", provenance `estimate/low`.

**Fix.** Correct the premise to "one of five" in the prompt/design docs; resolve and publish the ton conversion in the catalog and enforce it in `createLimeWorkOrder`.

**Regression.** + a 1 t/ac order debits the resolved price and lifts pH by the published curve; − an unresolvable unit is rejected with a specific code.

### F-I4 — Low — Low — [Low] fallback schemas over-advertise ignored arguments

**Evidence (source-verified).** `tools/input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer orders; caller price keys are ignored by handlers (correct), but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression.** + provider schema rejects a caller `priceCents` override; − a valid catalog `product` + integer `quantity` dispatches.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| F-I1/F-I2 inapplicable | previously reported | lime is a soil amendment with its own rate/spreader checks, not a fertilizer expiry path; `LIME_HOPPER_CAPACITY_KG`/`LIME_PH_CEILING` (`registry-work-order-lime.ts`) bound rate and window | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-I4 | Low | OPEN — Low — [Low] fallback schemas over-advertise ignored arguments |
| F-I5 | Medium | OPEN — Medium — [Medium] economic viability not established |
| F-L0 | Medium | OPEN — Medium — [Medium] "only catalog soil amendment" premise is stale; lime unit unresolved |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

