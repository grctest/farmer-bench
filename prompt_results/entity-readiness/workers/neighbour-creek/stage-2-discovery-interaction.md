# Stage 2: Discovery and interaction

**Verdict: PARTIAL.** The agent can discover Cedar Creek, but there is no water-body-specific interaction. Donation and neighbour trade explicitly reject `water_body`; the only positive exchange left is generic equipment sharing, plus complaint filing/response.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Discoverable via status tool | PASS | `get_community` returns every neighbour with `id`, `kind`, `standing`, `band`, `distanceKm`, `bearing`, `waterBody` (`src/farmbench/engine/community.ts:549-565`) | source-verified |
| Donation interaction | FAIL (by design) | donation kinds are only `food_bank`/`town` (`src/farmbench/engine/community.ts:94-97`); `donationPreconditions` returns `INVALID_COUNTERPARTY` (`src/farmbench/tools/registry/community.ts:268-278`) | source-verified |
| Neighbour trade interaction | FAIL (by design) | trade kinds are only `farm`/`beekeeper` (`src/farmbench/engine/community.ts:99-102`); `trade_with_neighbour` rejects others with `INVALID_COUNTERPARTY` (`src/farmbench/tools/registry/community.ts:873-884`) | source-verified |
| Positive interaction available | PARTIAL | `share_equipment` has no neighbour-kind gate (`src/farmbench/tools/registry/community.ts:1143-1149`) and grants +5 standing (`:1240-1245`) | source-verified |
| Complaint interaction available | PASS | `file_complaint` (`src/farmbench/tools/registry/community.ts:1565-1622`) and `respond_to_complaint` (`:1708-1820`) both address any neighbour id | source-verified |
| Drift-risk interaction | PASS | `get_drift_risk` includes the neighbour list and a water-setback read (`src/farmbench/tools/registry/community.ts:1824-1872`) | source-verified |

## Trace

- Public tools: `get_community`, `trade_with_neighbour`, `share_equipment`, `donate`, `file_complaint`, `respond_to_complaint`, `get_drift_risk`.
- Registration / availability: all in `communityToolEntries`; trade/donate/complaint are `M/A/E`, reads are `*`.
- Handler: `findNeighbour(state, neighbourId)` is the common resolver (`src/farmbench/engine/community.ts:234-240`).
- Engine mutation: `mirrorNeighbourStanding` writes both standing stores (`src/farmbench/tools/registry/community.ts:157-169`).
- Persisted state: neighbour standing, equipment-loan records, complaint notices.
- Observation / alert: `communityAlerts` forwards complaint notices with `respond_to_complaint` (`src/farmbench/engine/community.ts:1471-1502`).

## Note

A water body is a legitimate drift/setback/complaint party, but the "neighbour exchange" half of the documented interaction is absent. See finding NC-04.
