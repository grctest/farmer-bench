# Output feeds enterprise - agent-readiness audit

Lens: one enterprise's output is minted once, consumed once and settled.
Persona: an AI agent on a fixed-seed (`--seed 1`) season routes a harvest lot
through value-added processing, specialty post-harvest and diversified sinks
(digestate, field-to-energy), then tries to sell both the processed output and
the source lot, reconciling inventory and cash.

**Verdict: READY-WITH-GAPS.** Processing is a real mint-once/consume-once path
with keyed settlements. The gap is at the sale gate: `sell_product` checks the
finished-good gate but not the graded-lot gate, so a `*-GRADED` lot with an
expired shelf life can still settle there; and a finished good loses its source
herd identity once the source lot is gone, widening withdrawal checks to every
herd.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Lots, outputs and processing tools visible. |
| 2 | Value-added processing | [02-value-added-processing.md](02-value-added-processing.md) | Source consumed; one keyed output. |
| 3 | Specialty post-harvest | [03-specialty-post-harvest.md](03-specialty-post-harvest.md) | One `*-GRADED` lot; source not duplicated. |
| 4 | Diversified sinks | [04-diversified-sinks.md](04-diversified-sinks.md) | Digestate and energy sites are once-keyed. |
| 5 | Inventory consumption | [05-inventory-consumption.md](05-inventory-consumption.md) | Real balance, rejects over-consumption. |
| 6 | No-double-mint | [06-no-double-mint.md](06-no-double-mint.md) | Regrade/process refusals hold. |
| 7 | Zero-quantity residue | [07-zero-quantity-residue.md](07-zero-quantity-residue.md) | Zero raw lot refused; expiry pruned. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed cross-enterprise probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
