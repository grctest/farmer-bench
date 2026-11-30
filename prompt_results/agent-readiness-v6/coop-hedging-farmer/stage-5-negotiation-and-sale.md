# Stage 5 — Negotiation and sale

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Hidden seeded reservation and engine-mark price band reject caller price; sale quantity can still fall back to a caller value (F21-03). | src/farmbench/engine/negotiation.ts#seededReservationPriceCents / #negotiatedSalePriceWithinBand | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale`.
- **Registration and availability predicate** — Negotiation session with an accepted offer and a live lot.
- **Handler** — `submitNegotiationOffer` bounds rounds/expiry; settlement consumes the lot via `sellSpotLot`.
- **Engine mutation / Night caller** — Negotiation state mutated synchronously; no separate Night requirement.
- **Persisted state and invariants** — Session `settled` idempotently; state validated at commit.
- **Observation/alert** — `get_negotiation_status` discloses session; standing blocks return enabling tools.
- **Ledger/NAV settlement** — One balanced cash/crop-sales posting.
- **Exact source symbol / evidence class** — registry/advanced-systems.ts#advancedSystemsToolEntries, engine/negotiation.ts — source-verified

## Stage verdict

Partially functional: price trust is sound, but the accepted-offer quantity fallback (F21-03) leaves a caller-controlled sale size.

## Findings touching this stage

- **F21-03 (Low):** `settle_negotiated_sale` falls back to caller `quantity` when the accepted offer lacks one.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
