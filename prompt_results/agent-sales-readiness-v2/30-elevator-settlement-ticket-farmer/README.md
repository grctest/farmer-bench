# Elevator settlement ticket — agent-readiness audit

Lens: inspection defects, bin mixing and dockage adjust the ticket, and the live path and the
published helper must agree. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** `settle_elevator` builds a line-item ticket from the real lot,
reconciles it against posted cash and fails closed on variance; revealed defects and bin mixing do
change the grade used for pricing. The gap is the legacy numeric overload of
`elevatorSettlementCents`, which is a different formula with no internal caller.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Moisture, defects, dockage visible pre-haul. |
| 2 | Inspection | [02-inspection.md](02-inspection.md) | Seeded reveal downgrades the grade. |
| 3 | Bin mixing | [03-bin-mixing.md](03-bin-mixing.md) | Moisture spread changes grade → price. |
| 4 | Grade discount | [04-grade-discount.md](04-grade-discount.md) | Canonical table on the live path. |
| 5 | Ticket build | [05-ticket-build.md](05-ticket-build.md) | Ticket uses the real lot and lines. |
| 6 | Settlement cents | [06-settlement-cents.md](06-settlement-cents.md) | Legacy calculator ≠ ticket; reconciled at tool. |
| 7 | Tool wiring | [07-tool-wiring.md](07-tool-wiring.md) | `settle_elevator` is registered and pays. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash reconciles to the ticket. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
