# Nuisance-complaint farmer — audit index

Lens: neighbour nuisance complaints (odour, runoff, noise, trespass, drift, crop damage), standing and their price/term effects over a 365-day season through the public tool surface.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; claims are `source-verified` (file:line) or `committed-artifact`.

## Overall verdict: Fully functional

The full six-kind complaint taxonomy is live, complaints mutate persisted neighbour standing, standing feeds real price/term multipliers, and the Night pass applies event, causal, wildlife and security complaints exactly once each. Remaining issues are Low: a fixed 7-day dedup window, a standing lever that only moves neighbour-gated channels, and coarse target selection for non-drift events.

- Technical result: every stage has a live caller and a persisted consequence.
- Economic result: standing moves a ±5% price multiplier and a ±0.05 terms multiplier; the season-level profit delta was not re-probed.

## Enhancement pass

Original verdict -> enhanced verdict: **Fully functional -> Fully functional** (unchanged).
Re-derived against current `src/farmbench`: 2 findings confirmed, 1 corrected in scope
(FB54-L1 also covers security alarms), 0 invalidated, 0 new. The six-kind taxonomy, standing
mutation, neighbour-gated multipliers and Night application were re-verified in source; runtime
not re-probed. See [verification.md](verification.md#enhancement-pass).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Taxonomy](stage-2-taxonomy.md)
3. [Recording](stage-3-recording.md)
4. [Standing](stage-4-standing.md)
5. [Proximity](stage-5-proximity.md)
6. [Price and terms](stage-6-price-and-terms.md)
7. [Profit](stage-7-profit.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence: [verification.md](verification.md).

Design docs: `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
