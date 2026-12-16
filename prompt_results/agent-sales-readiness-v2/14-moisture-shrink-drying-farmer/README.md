# Moisture, shrink and drying — agent-readiness audit

Lens: shrink and drying fees take the wet-grain money while the published
moisture-discount helpers may be dead. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Scale shrink and drying fees are real deductions on the elevator ticket, and `dry_batch` really regrades and re-moistures a lot at a posted cost. The gap: `moistureDiscountCents` is preview-only (its sole caller is the observation/logistics preview), and the elevator's per-point moisture discount is reported but deliberately never deducted from net revenue.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Moisture and terms are visible before marketing. |
| 2 | Harvest moisture | [02-harvest-moisture.md](02-harvest-moisture.md) | Calibrated estimate stamps the lot; readable. |
| 3 | Published discount helpers | [03-published-discount-helpers.md](03-published-discount-helpers.md) | `moistureDiscountCents` has no settlement caller. |
| 4 | Drying decision | [04-drying-decision.md](04-drying-decision.md) | Estimates are pure; `dryGrainLot` mutates and regrades. |
| 5 | Shrink and fees | [05-shrink-and-fees.md](05-shrink-and-fees.md) | Both reach the ticket and net cash. |
| 6 | Ticket reconciliation | [06-ticket-reconciliation.md](06-ticket-reconciliation.md) | Shrink and drying print as named lines. |
| 7 | Dry-versus-wet choice | [07-dry-versus-wet-choice.md](07-dry-versus-wet-choice.md) | Both routes post real cash. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real money; no committed comparison. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
