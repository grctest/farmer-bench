# Direct channel — agent-readiness audit

Lens: CSA/local/food-hub premiums scale with standing under daily capacity, certification gates and
packing labour. Persona: an AI agent running one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The crop direct-sale path is fully wired: catalog channels load,
the premium scales with standing, capacity is enforced, labour is posted, certification gates the
sale and standing changes for the next round. Gap: the livestock-product branch of the same tool
pays the headline premium unscaled by standing.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Channel reads show premium, capacity, gates. |
| 2 | Premium | [02-premium.md](02-premium.md) | Standing-scaled for crops; not for animal products. |
| 3 | Capacity | [03-capacity.md](03-capacity.md) | Daily cap enforced per channel/crop/unit. |
| 4 | Labour | [04-labour.md](04-labour.md) | Labour cents posted as a real cost. |
| 5 | Standing | [05-standing.md](05-standing.md) | Delta persisted, read by next premium. |
| 6 | Certification gates | [06-certification-gates.md](06-certification-gates.md) | Channel gate + premium, reason surfaced for crops. |
| 7 | Catalog and tools | [07-catalog-and-tools.md](07-catalog-and-tools.md) | Nine channels load; `sell_direct` routed. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash, labour and standing all move. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
