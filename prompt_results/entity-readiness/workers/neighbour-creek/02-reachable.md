# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites,
phase locks, capacity, inventory, cash, certifications and enabling tools let a
correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Discovery from observation | `buildObservation` neighbours rows (`engine/observe-views.ts#…` 2158–2183: id, name, kind, distanceKm, bearing, standing); `get_community` → `communityReport` (454–547) adds band, `waterBody`, `complaints` | source-verified |
| Reputation discovery with correct key | `tools/registry/community.ts#get_reputation` prefix branch 437–465 resolves `neighbour:neighbour-creek` to the neighbour row and publishes standing/band/complaints/`counterpartyKind` | source-verified |
| Spatial/drift discovery | `get_drift_risk` (1904–1972) returns `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback: waterSetbackGate(...)`, `neighbours: communityReport(state).neighbours` and `enablingTool: 'spray_field'`; phase `'*'` | source-verified |
| Direct agent interaction | `tools/registry/community.ts#file_complaint` (1613–1683): phase `'M/A/E'`, `neighbourId` resolved by `findNeighbour`, `kind` validated against `COMMUNITY_COMPLAINT_KINDS` (drift/odour/runoff/noise/trespass/crop_damage), magnitude clamped [0.5, 1.5] by `clampComplaintMagnitude` (community.ts 177–183) | source-verified |
| Trade/donation interaction not available for a water body | `community.ts#TRADE_COUNTERPARTY_KINDS` = `farm`, `beekeeper` (99–102); `#DONATION_COUNTERPARTY_KINDS` = `food_bank`, `town` (94–97); `counterpartyKindForNeighbour` returns `ineligible` for `water_body` (113–119). `trade_with_neighbour` rejects with specific `INVALID_COUNTERPARTY` + `enablingTool: 'get_community'` (895–906) | source-verified |
| Standing repair interaction is reachable for any neighbour | `share_equipment`/`return_equipment` accept any `findNeighbour` id (community.ts registry 1172–1285, 1298–1373); on-time return gives +5 standing via `mirrorNeighbourStanding` (1360–1367) | source-verified |
| No hidden phase/cash/cert gate on the creek tools | `availableToolsForState` (`tools/registry.ts` 1054–1088) filters phase + admitted + `available`/`prerequisite`; creek reads declare none; `file_complaint` requires no inventory/cash/certification (it mutates standing only) | source-verified |
| Caller-forged value resistance | `get_drift_risk` ignores caller `windMs`/`windDirectionDeg` and derives weather from `dailyWeather(seed, day)` (1913, 1933–1934), echoing them in `ignoredArgs`; `file_complaint` magnitude is clamped; standing delta recomputed by `complaintStandingDelta` (community.ts 191–198) | source-verified |

## Complete trace

- **Public tool/action + exact schema:** as stage 1, plus the action schemas
  `file_complaint(neighbourId, kind, magnitude)` and
  `respond_to_complaint(complaintId, neighbourId, kind)`.
- **Registration/availability predicate:** `availableToolsForState(state,
  phase)` with `toolsForPhase(phase)`; `'*'` reads available in every phase;
  action tools in morning/afternoon/evening. No domain unlock, inventory, cash
  or certification prerequisite on the creek path.
- **Handler → engine mutation → scheduler/Night:** reachability ends at the
  handler; mutation and Night callers are traced in stage 3.
- **Persisted state/invariants:** opening state from `scenario.ts` 752–765;
  `assertCommunity`/`assertReputation` in `invariants-community.ts`.
- **Observation/alert:** `buildObservation`, `get_community`, `get_drift_risk`;
  complaint alerts in `communityAlerts` (community.ts 1740–1764).
- **Ledger/NAV settlement:** N/A to reachability; see stage 6.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Pass** for the stakeholder's actual seam: the creek is discoverable and the
agent can change its standing through a public tool (`file_complaint`) with a
correct, non-forged argument set. There is deliberately **no** buy/sell/donate
channel for a water body; that is an explicit, specific rejection, not a hidden
state requirement. The agent should not expect a trade price from this
stakeholder; see stage 4 and NCR-A1 for the one misleading read.
