# Prompt: The nuisance-complaint farmer

Audit report for `prompts/environmental-prompts/54-nuisance-complaint-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes (seed 1) on
2026-12-28.

## Verdict

**PASS — the six-kind complaint taxonomy is live and priced end-to-end, and the
three blocking tool-surface/behaviour defects are fixed.**

- Technical support: every cited anchor resolves; all six kinds mutate state and
  settle; standing is a real NAV bucket.
- Remediation (2026-12-30): F1–F12 are implemented at the root cause. Noise no
  longer fires on completed work orders; event and causal complaints share a
  kind-aware target (with drift selecting the crop-matched farm and wildlife
  targeting the field-adjacent farm); `respond_to_complaint` accepts the
  observation's `complaintId`; `get_reputation` exposes its whole-graph read;
  catalog event severity now moves magnitude; repeat nuisances compound under a
  per-season cap; state reads publish `complaints`, `complaintKinds`, the
  standing NAV/terms/lease economics and the co-op premium threshold; and
  `file_complaint` enforces the published proximity radius.
- Runtime support: `runtime-probed` on seed 1 through the public dispatcher
  (`get_observation`, `get_community`, `get_drift_risk`, `trade_with_neighbour`,
  `file_complaint`, `respond_to_complaint`), the real night consumer
  (`applyCommunityComplaintEvents`) and the new targeted regression suite
  `tests/unit/engine/nuisance-complaint-remediation.test.ts` (13 tests, pass).
- Economic result: a 365-day seed-1 calendar comparison puts a 95-standing year
  $2,660 above a fully complained year (7 neighbours × 95 points × $4/point) and
  a 1,000 kg hay sale $20 higher; the runner's own standing counterfactual passes
  at $2,800. Not cosmetic.
- Blocking defects: none. All Medium findings (F1–F4) are resolved; Info items
  I1–I4 are documented/published rather than hidden.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Fixed-seed dispatcher/engine probes; outputs in `probes/` | stages 1–7 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-taxonomy.md](02-taxonomy.md)
- [03-recording.md](03-recording.md)
- [04-standing.md](04-standing.md)
- [05-proximity.md](05-proximity.md)
- [06-price-and-terms.md](06-price-and-terms.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | Fresh-run orientation: observation, community report, drift risk, reputation | `probes/probe-orientation.seed1.out` |
| `probes/probe-complaint-observation.seed1.ts` | Post-complaint `complaintChain`, alert, standing ledger | `probes/probe-complaint-observation.seed1.out` |
| `probes/probe-taxonomy.seed1.ts` | Six-kind `file_complaint` table; catalog community events through the night consumer | `probes/probe-taxonomy.seed1.out` |
| `probes/probe-recording.seed1.ts` | Causal night signals, replay/dedup, response settlement, completed-order noise bug | `probes/probe-recording.seed1.out` |
| `probes/probe-standing.seed1.ts` | Multiplier table, `$4/point` NAV proof, clamp/daily dock trace | `probes/probe-standing.seed1.out` |
| `probes/probe-proximity.seed1.ts` | Neighbour distance/exposure table, `get_drift_risk`, wildlife alerts, far-neighbour complaint | `probes/probe-proximity.seed1.out` |
| `probes/probe-price-terms.seed1.ts` | Neighbour buy/sell price at standing 0/20/50/80/100; band/co-op eligibility | `probes/probe-price-terms.seed1.out` |
| `probes/probe-profit.seed1.ts` | 365-day good (95) vs complaint (0) NAV, hay sale delta, standing counterfactual | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| F1 | Medium | Noise fires on `status: 'complete'` work orders (checked against `'completed'`) |
| F2 | Medium | Event-path complaints target `neighbours[0]`; causal path uses `complaintTargetForKind` |
| F3 | Medium | `respond_to_complaint` schema requires `neighbourId`, though `complaintId` is the handle the agent has |
| F4 | Medium | `get_reputation` whole-graph read unreachable (schema requires an id) |
| F5 | Low | `nearestSensitiveNeighbour` excludes drift-exposed adjacent farms |
| F6 | Low | Wildlife crop-damage complaint lands on the water body, not a field-adjacent neighbour |
| F7 | Low | Catalog event severity is ignored for complaint magnitude (band midpoint always) |
| F8 | Low | Fixed 7-day dedup collapses repeated nuisances |
| F9 | Low | `externalities.neighbours` rows omit `complaints` count |
| F10 | Low | Six complaint kinds are not published in state reads |
| F11 | Low | `file_complaint` has no proximity gate |
| F12 | Low | `communityStandingNavHint` is a zero-caller export |
| I1 | Info | Spray standing pricing is opt-in (`--spray-standing-pricing`), off by default |
| I2 | Info | Standing NAV credit is book-only (zero in forced-liquidation basis) |
| I3 | Info | All six complaint kinds converge to one standing lever (5–7 points) |
| I4 | Info | Complaint sign is mixed: cheaper neighbour buy terms and lower lease bids offset NAV/sale loss |

## Method

- Read the required docs: `README.md`, `lat.md/community-welfare.md`,
  `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`. No `plans/`,
  `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was read.
- Verified every `src/...#symbol` anchor cited in section 4 of the prompt
  (`verification.md`) and the additional anchors cited in the stage docs.
- Ran eight fixed-seed probes on seed 1; every `runtime-probed` claim cites a
  stored output under `probes/`. No live model provider was invoked.
