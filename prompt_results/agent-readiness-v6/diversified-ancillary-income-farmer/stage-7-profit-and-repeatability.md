# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support partially functional (F18-01, F18-02).

## Scope

Two offering/settlement cycles or equivalent second season path through day 365; denied coverage, exhausted caps, duplicate annual settlement, retirement, invariant durability. Separate technical support from economic viability.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All diversified tools registered. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `diversification.ts#diversificationToolEntries` | source-verified | Pass |
| Reachable | Gates verified per stage. | `active-domains.ts#activeDomains` | source-verified | Pass |
| Executed | Handler→engine→ledger chains verified. | `diversified-enterprises.ts`; `ancillary-income.ts`; `power-system.ts` | source-verified | Partial |
| Effective | Caps/idempotency real; digestate income (F18-02) and residual liability (F18-01) distort settlement. | `findings-and-fixes.md` | source-verified | Partial |
| Observable / recoverable | Typed rejections and enabling tools. | `observe.ts#buildObservation`; `tool-codes.ts#TOOL_RESULT_CODES` | source-verified | Pass |
| Settled / durable | Invariants asserted after mutation/tick by construction; no runtime confirmation. | `state/invariants.ts#assertStateInvariants`; `state/invariants-extra.ts#assertDiversifiedState` | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; **no fixed-seed 365-day run**, so profitability not measured. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** see stages 1–6.
- **Registration / availability predicate:** diversified/power/digester domains.
- **Handler:** verified per stage.
- **Engine mutation:** revenue, capital, inventory and liability mutations traced.
- **Scheduler / Night caller:** energy/biogas settlement are manual tools; finance Night passes handle obligations.
- **Persisted state / invariants:** diversified records bounded.
- **Observation / alert:** typed codes and enabling tools.
- **Ledger / NAV / settlement:** revenue/liability postings; two findings distort correctness.

## Positive path (proposed, not executed)

Fixed-seed run: two agritourism offerings, one energy settlement, one biogas settlement with digestate use, ancillary jobs within caps; assert positive diversified margin and correct NAV.

## Negative / guard path (proposed, not executed)

Duplicate annual settlement, exhaust caps, retire with zero cash; assert no double income and residual liability visible (currently fails per F18-01/F18-02).

## Findings touching this stage

- **F18-01 (Medium)**, **F18-02 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run; terminal state/invariants/profitability **not runtime-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.
