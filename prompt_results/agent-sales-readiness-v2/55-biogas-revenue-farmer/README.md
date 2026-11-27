# The biogas revenue farmer — agentic readiness audit (v2)

**Verdict: mechanics live, feedstock and evidence incomplete.** Herd/power gates, capital debit, once-year cash and soil-nutrient digestate application are real; the advisory-seam suspicion is stale. Gaps: no manure mass debited as feedstock, committed lens is a proxy shared with lens 56, coproduct credit is a valuation not a sale.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- Digester tools at `src/farmbench/tools/registry/diversification.ts:362,387,448` inside `diversificationToolEntries` (`:92`).

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Herd, power, digester status published; one field mislabeled. |
| 2. Build gate | [stage-2-build-gate.md](stage-2-build-gate.md) | Herd size and `powerAvailable` genuinely block construction. |
| 3. Feedstock | [stage-3-feedstock.md](stage-3-feedstock.md) | Digestate minted from herd head; no manure debit. |
| 4. Revenue | [stage-4-revenue.md](stage-4-revenue.md) | Flat annual cash posted once per year. |
| 5. Resale share | [stage-5-resale-share.md](stage-5-resale-share.md) | `DIVERSIFIED_RESALE_SHARE` sets structure resale and NAV. |
| 6. Digestate | [stage-6-digestate.md](stage-6-digestate.md) | Application debits lot and changes soil nitrogen. |
| 7. Tools and price | [stage-7-tools-and-price.md](stage-7-tools-and-price.md) | Build/settle/apply tools exposed; no caller price path. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is a shared proxy; no probe run. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (Medium): no manure feedstock debit into the digester.
- F-02 (Medium): committed lens is a traceability proxy shared with lens 56.
- F-03 (Low): observation reports NAV delta as annual revenue.
- F-04 (Low): coproduct credit is a valuation, not a sale.
