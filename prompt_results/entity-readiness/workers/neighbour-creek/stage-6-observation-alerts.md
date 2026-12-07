# Stage 6: Observation and alerts

**Verdict: PARTIAL.** The creek is fully described by `get_community`/`get_reputation`, and complaint alerts name the response tool, but the default observation tail exposes only the community average plus the reputation graph, not the per-neighbour live band, and the graph can be stale.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Status tool discloses standing band | PASS | `get_community` returns `standing`, `band`, `distanceKm`, `bearing`, `waterBody`, `complaints` per neighbour (`src/farmbench/engine/community.ts:549-565`) | source-verified |
| `get_reputation` discloses creek | PASS | neighbour branch returns `score`, `standing`, `termsMultiplier`, `band`, `complaints`, `kind` (`src/farmbench/tools/registry/community.ts:421-447`) | source-verified |
| `buildObservation` discloses per-neighbour state | PARTIAL | community block is only `averageStanding`, `band`, `complaintChain`, counts (`src/farmbench/engine/community.ts:1239-1266`, wired at `src/farmbench/engine/observe-views.ts:1619`); per-counterparty list is score/band only (`src/farmbench/engine/observe-views.ts:3699-3708`) | source-verified |
| Alert names next enabling tool | PASS | `communityAlerts` message says `respond_to_complaint` and sets `enablingTool` (`src/farmbench/engine/community.ts:1471-1502`) | source-verified |
| Hidden standing change | PARTIAL | Night/drift complaints change `neighbours` without the mirrored graph (stage 5), so the observation graph can lag | source-verified |

## Trace

- Public tool/action: `get_community`, `get_reputation`, `get_drift_risk`, observation tail.
- Registration: `communityToolEntries` (`src/farmbench/tools/registry/community.ts`).
- Handler: `communityReport` (`src/farmbench/engine/community.ts:476-567`); `communityObservationBlock` (`:1239-1266`); `communityAlerts` (`:1471-1502`).
- Engine mutation: none (read-only).
- Persisted state: neighbour row and reputation map.
- Observation / alert: as above.
- Ledger / NAV settlement: none.

## Note

An agent that reads only the observation tail can see an average band and a stale counterparty score rather than Cedar Creek's live standing. See NC-01.
