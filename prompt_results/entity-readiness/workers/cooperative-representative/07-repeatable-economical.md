# Gate roll-up — Repeatable and economical (superseded index)

Refreshed from the prior packet. Authoritative detail: [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md), [04-capital-calls-and-capacity.md](04-capital-calls-and-capacity.md), [11-failure-modes.md](11-failure-modes.md).

**Result: Not verifiable at runtime; source structure partial.** Replay/id guards are source-evidenced (year-derived call/failure keys, constant default-debt key, lot consumption, balanced postings, registered result codes, non-destructive rejections), and no money-mint path was found. A second season has no code path that resets standing, equity or call history.

Repeated-cycle friction remains: same-day booking is not required (COOP-M1), two capacities disagree (COOP-M3), missed delivery is not a co-op default (COOP-M4), crop/slot (COOP-M6) and lien (COOP-M7) gates are missing, and the year-end patronage pass is unreachable (COOP-N1).

Technical support: **Partially functional** (source). Economic viability: **not established** — no fixed-seed 365-day run or second-season probe was performed, and scripted reference profitability is not evidence for this relationship.

Evidence class: source-verified structure; runtime not re-probed.
