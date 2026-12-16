# Calf / piglet product — agent-readiness audit

Lens: catalog product coverage for young stock; beef-calf and piglet rows both exist and must settle
to cash. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface
(no live model provider).

**Verdict: READY-WITH-GAPS.** Both `beef-calf` and `piglet` are real catalog rows, `speciesForLivestockProduct` maps each to the right species (`beef_cow_calf`, `swine`), and `sellLivestockProduct` settles cash or a receivable with processor standing. Gaps: the species map is a hard-coded switch, and a live-head sale only removes animals for the matching cull product.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Herds and product lots readable. |
| 2 | Catalog lookup | [02-catalog-lookup.md](02-catalog-lookup.md) | Both calf and piglet rows exist. |
| 3 | Species mapping | [03-species-mapping.md](03-species-mapping.md) | Piglet→swine; unknown refused, not misrouted. |
| 4 | Grade outcome | [04-grade-outcome.md](04-grade-outcome.md) | Grade reaches settlement via settled price. |
| 5 | Sale call | [05-sale-call.md](05-sale-call.md) | Caller price rejected; engine quote settles. |
| 6 | Animal mutation | [06-animal-mutation.md](06-animal-mutation.md) | Head removed only for matching cull product. |
| 7 | Settlement ticket | [07-settlement-ticket.md](07-settlement-ticket.md) | Cash or pickup receivable, standing recorded. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash/receivables/NAV move. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
