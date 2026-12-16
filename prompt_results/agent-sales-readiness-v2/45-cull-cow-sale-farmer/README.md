# Cull cow sale — agent-readiness audit

Lens: cull animals sell through a no-counterparty path with engine price curves and standstill gates.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live
model provider).

**Verdict: READY.** The live-head sale prices from the engine cull curve (weight × price × condition,
cull class and lateness), refuses caller price marks, blocks withdrawal/quarantine/standstill/deadstock through one gate, and prices transport welfare into the payout.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Herd, cull quote and gates readable. |
| 2 | Cull selection | [02-cull-selection.md](02-cull-selection.md) | Per-animal weight and class derive the price. |
| 3 | Engine price curve | [03-engine-price-curve.md](03-engine-price-curve.md) | Both helpers are authoritative in the sale. |
| 4 | Standstill gate | [04-standstill-gate.md](04-standstill-gate.md) | `saleGateForHerd` blocks, not warns. |
| 5 | Transport welfare | [05-transport-welfare.md](05-transport-welfare.md) | Shrink/mortality multiplier changes cash. |
| 6 | Sale call | [06-sale-call.md](06-sale-call.md) | `sellLivestock` engine-priced; caller price ignored. |
| 7 | Settlement ticket | [07-settlement-ticket.md](07-settlement-ticket.md) | Cash posted, head/book value removed. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash, herd and standing move. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
