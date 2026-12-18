# Stage 4 — Drift terms

**Stage verdict: Partial.** Drift is real geometry with live consequences: the ticket buffer feeds a wind-scaled setback and downwind deposition factor, complaint probability is multiplied by ticket completeness, and complaints debit neighbour standing through a persisted chain. However, the ticket buffer changes complaints but **not** efficacy (which uses only the label buffer), the read-back identity/day is never validated against the operator or clock at settlement, and two drift-risk tolerances (0.35 vs 0.25) remain despite a doc claim of one authority.

**Audit frame:** seed 1 (recorded, not executed); `standard` ruleset; default owner-only opening; 365-day / 1,460-tick horizon, 4 phases/day. **Runtime behavior not re-probed.**

## Evidence matrix

| Concern | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Ticket buffer / setback | `spray_field` `bufferM`/`buffer_m` | field-work entry, phase M/A/E | `extractSprayTicketFields` finite & ≥0; stored in effectData | `sprayPassGeometry` uses `effectData.bufferM ?? label.bufferM ?? 0` | completion hook | order effectData; `assertFieldChemicalState` | none direct | complaint debit (below) | `spray-ticket-terms.ts#extractSprayTicketFields:526-543`; `crop-interventions.ts#sprayPassGeometry:264-285` | source-verified |
| Wind-scaled setback | n/a (pure) | n/a | `driftSetbackDistanceM({baseBufferM, windMs})` = base + max(0, wind−5)×6 m | none | called in `sprayPassGeometry` and efficacy path | none | none | none | `engine/weather.ts#driftSetbackDistanceM:1685-1696` | source-verified |
| Downwind deposition | n/a (pure) | n/a | `driftDepositionFactor` — 0 inside buffer or ≥90° off downwind, decays with distance, scales wind to 12 m/s | none | called via `sprayDriftExposureFromGeometry` | none | none | none | `engine/weather.ts#driftDepositionFactor:1650-1682`; `crop-interventions.ts:287-302` | source-verified |
| Completeness multiplier | n/a (pure) | n/a | `sprayTicketDriftMultiplier`: 0.5 complete+readBack, 0.75 complete/specific, 1.5 vague | none | `applySprayWorkOrder` completion | reads effectData | none | multiplies complaint probability | `spray-ticket-terms.ts#sprayTicketDriftMultiplier:167-183`; `crop-operations.ts:1224-1227` | source-verified |
| Complaint chain | n/a (engine) | n/a | `applySprayDriftComplaints` rolls seeded `weather` stream per neighbour; `recordDriftComplaint` → standing delta | `state.neighbours[].standing`, `notices[]`, complaint chains | scheduler completion / `recordSprayStopBreachViolations` for stop breaches | `community` standing seam; `assertCommunity` | `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` | standing multiplier on sales; no direct ledger here | `crop-interventions.ts#applySprayDriftComplaints:344-438`; `community.ts#recordDriftComplaint` | source-verified |
| Risk tolerance | `get_drift_risk` / `spray_field` drift gate | community registry + field-work | community delegates to `application-constraints.sprayDriftDecision` at 0.25; `spray_field` uses default 0.35 | none | tool booking | none | risk readout | none | `application-constraints.ts#sprayDriftDecision:40-66`, `#DRIFT_RISK_TOLERANCE:29`; `community.ts:1033-1052`; `field-work.ts:385-416` | source-verified |

## Complete trace

**Exposed / reachable.** Ticket buffer, read-back and stop rule are admitted by the `spray_field` schema and normalized from snake aliases. `get_drift_risk` publishes a continuous hold/proceed verdict with a risk band; `get_spray_stop_status` publishes a breach verdict (stage 1). **source-verified.**

**Executed / effective — live path.** At completion, `applySprayWorkOrder` computes `ticketMultiplier = sprayTicketDriftMultiplier({fieldId, effectData})` (`crop-operations.ts:1224-1227`) and passes it to `applySprayDriftComplaints` (`:1251-1259`) or to `priceSprayStopBreach` (`:1236-1245`, which forwards it as `driftMultiplier`). Inside `applySprayDriftComplaints`:

- `baseBufferM = effectData.bufferM ?? LABEL[productId].bufferM ?? 0` (`:363-365`) — the ticket buffer is authoritative when present.
- `sprayPassGeometry` applies `driftSetbackDistanceM` (`:279-282`) — wind above 5 m/s widens the setback by 6 m per m/s.
- Per downwind, exposed neighbour: `factor = sprayDriftExposureFromGeometry` → `driftDepositionFactor` (`:287-302`); `probability = min(1, factor × 1.5 × driftCover × driftMultiplier × (1 + risk))` (`:405-408`).
- A seeded `weather`-stream roll decided by order id and neighbour id gates a `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` and a standing debit with magnitude `sprayComplaintMagnitude(factor × (1 + risk))` (`:390-424`).

This is a genuine live loop: complete tickets halve/quarter complaint odds; vague/blank tickets carry 1.5×. **source-verified.** It is a probabilistic price, not a deterministic execution guarantee.

**Buffer parity gap.** The same ticket buffer is **not** used by efficacy. The efficacy drift factor is computed from `label?.bufferM ?? 0` only (`crop-operations.ts:1038-1056`), and `sprayCoverageEfficacy` receives `driftFactor`, `setupFactor`, `scoutingFactor`, `subLabelFactor` but no ticket term (`:1081-1087`). So a carefully written `bufferM` reduces complaint exposure but does not improve crop deposition/efficacy — the label setback, not the operator's buffer, governs on-target retention. **source-verified.** This is part of T-01.

**Read-back identity/day.** `parseSprayReadBack` accepts `{confirmed, day, operatorId}` with `confirmed` boolean and an optional safe-integer day ≥1 (`spray-ticket-terms.ts:477-519`). `isReadBackConfirmed` checks only `confirmed === true` (`:104-106`) — the `day` and `operatorId` are never compared to the completion clock or the bound operator at settlement. A caller can stamp a confirmed read-back with an arbitrary day/operator and receive the 0.5 multiplier. This is a caller-attested grade that is persisted without corroboration (T-03, Medium). **source-verified.**

**Risk tolerance split (N-03, Medium).** `application-constraints.ts#DRIFT_RISK_TOLERANCE` is 0.35 (`:29`) and is the default in `sprayDriftDecision` (`:40-66`), which the `spray_field` booking gate calls (`field-work.ts:392`, import at `:20`). `community.ts#SPRAY_DRIFT_RISK_TOLERANCE` is 0.25 (`:1033`); community's decision delegates to the same function but passes 0.25 explicitly (`:1043-1046`), and `get_drift_risk` uses it (`registry/community.ts:1953`). For risk in (0.25, 0.35] the booking gate proceeds while the advisory says HOLD. `lat.md/compliance-trade.md:49` and `lat.md/community-welfare.md:19` claim one shared tolerance authority. **source-verified + committed-artifact.**

**No default stop cutoff.** With no `stopRule`, `sprayStopBreach` returns no breach (`spray-ticket-terms.ts:264-265`) and the label supplies no default wind/rain cutoff, so a profit-seeking agent can omit the field and never face the stop mechanic. This is T-03's companion control gap (stage 5). **source-verified.**

**Settled / durable.** Standing deltas and notices persist in `extendedSystems.community` and `state.notices`, validated by `assertCommunity`/`assertStateInvariants` (`:127-196`); notice ids are stable (`NOTICE-SPRAY-DRIFT-<order>-<neighbour>`), so a replay cannot double-file. Sales read the same standing multiplier. **source-verified.**

## Stage findings

- **T-03 (Medium)** — ticket read-back is an uncorroborated caller attestation; no label-derived default stop rule; buffer not consumed by efficacy.
- **N-03 (Medium)** — two drift tolerances (0.35 booking vs 0.25 advisory) contradict one-authority docs.

## Evidence labels

**source-verified** = current `src/` read; **committed-artifact** = `lat.md` claims; **runtime-probed** = none; **historical** = none material.
