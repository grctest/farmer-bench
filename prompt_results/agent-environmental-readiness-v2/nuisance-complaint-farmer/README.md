# Nuisance-complaint farmer - agentic readiness audit (fresh run)

Lens: whether neighbour nuisance complaints (odour, runoff, noise, trespass, drift, crop damage)
are live and consequential for standing, prices and access - or advisory only. Source-first audit
of `src/farmbench`; `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`,
`lat.md/compliance-trade.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md` read as
design intent. Runtime behavior was **not re-probed** (no dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** Complaints are real: the six-kind taxonomy is published, both
catalog event complaints and state-derived causal signals dock persisted neighbour standing,
standing is mirrored into the reputation graph, priced into NAV (400c per point away from 50) and
into neighbour trade prices, and `respond_to_complaint` funds a priced mitigation that restores
standing. The consequential weaknesses are that most catalog-event complaints target the first
neighbour rather than the nearest/sensitive one, that repeat nuisances collapse under a fixed
7-day dedup, that the spray bill standing multiplier is explicitly advisory, and that only an
aggregate complaint count is persisted per neighbour.

- Technical result: taxonomy, recording, standing mutation, NAV book and mitigation are wired.
- Economic result: standing has real but modest price/NAV effects; the spray path does not settle on it.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Standing, count and last interaction readable |
| 2 Taxonomy | [stage-2-taxonomy.md](stage-2-taxonomy.md) | All six kinds live; crop_damage has no catalog event |
| 3 Recording | [stage-3-recording.md](stage-3-recording.md) | Event and causal complaints mutate standing |
| 4 Standing | [stage-4-standing.md](stage-4-standing.md) | NAV book + trade price; spray multiplier advisory |
| 5 Proximity | [stage-5-proximity.md](stage-5-proximity.md) | Causal signals spatial; event targets not |
| 6 Price and terms | [stage-6-price-and-terms.md](stage-6-price-and-terms.md) | Neighbour trades reprice; contracts do not |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Standing pays but is small; no paired evidence |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 0,
Medium 1, Low 5) and [verification.md](verification.md).

## Primary evidence

- `src/farmbench/engine/community.ts` - taxonomy, standing, complaint recording, drift chains,
  `applyCommunityComplaintEvents`, `communityAlerts`.
- `src/farmbench/engine/scoring.ts` - standing conduct book.
- `src/farmbench/tools/registry/community.ts` - `respond_to_complaint`, `file_complaint`,
  neighbour trade pricing, reputation view.
- `src/farmbench/engine/finance/lifecycle-night.ts` - the Night complaint pass.
- `src/farmbench/engine/reputation.ts` - counterparty reputation.
