# Rumour reliability farmer — audit index

**Verdict: MOSTLY FUNCTIONAL — trust signal is live and event flags reach a real decision path, but flag effects are domain-agnostic and rumour staleness is inert.**

Lens: rumours carry a usable trust signal and event-knowledge flags actually change decisions. Persona: an AI agent playing a fixed-seed (`--seed 1`) season, weighting seeded briefing rumours by reliability, attending events for flags, then checking whether flags change a risk rate or work order. **Method: source-verified only** — no runtime probe was run (`bun` unavailable); claims cite live caller chains.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Rumours/tags/tools surfaced |
| 2 Seeded generation | [02-seeded-generation.md](02-seeded-generation.md) | Deterministic, 7 items |
| 3 Trust signal | [03-trust-signal.md](03-trust-signal.md) | Live confidence |
| 4 Tool exposure | [04-tool-exposure.md](04-tool-exposure.md) | Both tools registered |
| 5 Event flags | [05-event-flags.md](05-event-flags.md) | Attendance grants persisted flag |
| 6 Flag effect | [06-flag-effect.md](06-flag-effect.md) | **Domain-agnostic fidelity only** |
| 7 Decision and settlement | [07-decision-and-settlement.md](07-decision-and-settlement.md) | Indirect sale effect only |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Staleness tag inert |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 0 High, 2 Medium, 1 Low |

**Design anchor read:** `README.md`, `lat.md/information-programs.md#Advice and rumours` (non-test docs only). Advice pricing, sensors and consultations are out of scope except where a flag changes them.

**Headline:** rumours are genuinely delivered through `get_observation`, and `attend_event` genuinely persists a knowledge flag that reaches `get_advice`'s fidelity multiplier. What does not exist is a live consumer of the *named* risk reductions (`knowledgeFlagReduction` values) — the flag only tightens generic advice noise.
