# 05 — Observable and recoverable

Question: does the agent see `neighbour-orchard`'s standing, its spatial context and the next enabling tool; are rejections specific, non-destructive and recoverable?

## Observation disclosures

`buildObservation` (`src/farmbench/engine/observe.ts`) assembles `externalities` from `observe-views.ts#projectExternalities`:

- `externalities.neighbours[]` — id, kind, name, acres, cropId, distanceKm, bearing, sensitiveCrop, standing, lastInteractionDay, donations count and bounded donation history.
- `externalities.community` — `communityObservationBlock(state)`: averageStanding, band, complaintChain (neighbour, kind, day, standingDelta), donation rules/intake, equipment loans, and a `standingLedger` with per-neighbour standing, pricedStanding, donatedPoints, band, complaints, distanceKm.
- `externalities.communityConduct` — rounded average community standing.
- `externalities.environmentalQuality.standingCents` — the signed NAV component.

`get_community` returns the same `communityReport` plus `buyerStaff`. `get_reputation('neighbour:neighbour-orchard')` returns the standing, band, terms multiplier and complaint count.

Alerts: `community.ts#communityAlerts` turns every complaint notice into an alert carrying `enablingTool: 'respond_to_complaint'`, and `observe-views.ts` merges it into the observation alert fan-in. `observe-alerts.ts` maps `SPRAY_DRIFT_COMPLAINT` to `respond_to_complaint`. `respond_to_complaint` feedback is a persisted `NOTICE-COMPLAINT-RESPONDED-<id>` notice.

Observability gaps found:
- `Observation.externalities.community` in the declared type in `observe.ts` omits the runtime `standingLedger`, `donationRules`, `intake` and `equipmentLoans` fields. The runtime object carries them, so JSON consumers see them; TypeScript consumers of the `Observation` type do not (Low, type drift).
- `complaintChain` rows carry `standingDelta` but no `enablingTool` and no neighbour distance; the agent must look at `externalities.neighbours` and the alerts. The alert path supplies `respond_to_complaint`, so this is friction, not a hidden state.
- A direct write through `adjustNeighbourStanding` (used by co-op departure/default/failure, agritourism, late custom work, security-alarm investigation, animal rehoming) updates `state.neighbours[].standing` without writing `neighbour:<id>` in the reputation graph. `get_reputation('neighbour:…')` still shows the correct standing (it overrides with `neighbour.standing`), but `get_reputation()` with no argument lists a stale `counterparties` graph. The orchard path's own writes (`trade_with_neighbour`, complaints, `respond_to_complaint`) do mirror, so this is a consistency gap in adjacent writers (Medium, OR-06).

## Failure modes and recovery

| Scenario | Behaviour | Specific? | Non-destructive? | Recoverable? | Class |
|---|---|---|---|---|---|
| Missing neighbour / wrong id | `trade_with_neighbour`, `file_complaint`, `donate`, `share_equipment` → `UNKNOWN_NEIGHBOUR` with the supplied id; state unchanged | yes | yes | re-query `get_community` | source-verified |
| Caller sends bare `neighbour-orchard` to `get_reputation` | fabricated neutral score 50, no error | **no** (silent wrong answer) | yes | use `neighbour:neighbour-orchard`; no hint returned | source-verified |
| Out-of-range standing | no public setter. `adjustNeighbourStanding` clamps to 0..100 (`clampStanding`); `file_complaint` clamps magnitude to 0.5..1.5 and echoes raw value in `ignoredArgs` | yes | yes | n/a | source-verified |
| Sale blocked by safety gate | `neighbourSaleBlock` returns code (`HONEY_WITHDRAWAL_ACTIVE`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`, `EXPIRED_PRODUCT`) plus `enablingTool` and, when available, `disposal` | yes | yes | follow `enablingTool` / `dispose_expired_finished_good` | source-verified |
| Low standing blocking a sale | **not implemented for neighbours** — low standing reduces sale proceeds (to 0.95×) and raises purchase cost (1.05×); there is no `LOW_STANDING` refusal. Buyer/regulator standing has its own blocks (`buyerStandingBlock`) | n/a by design | n/a | trade at adjusted price | source-verified |
| Missed lease notice | not an orchard path; the lessor key is `landlord-hansen`. `negotiate_lease` gives `UNKNOWN_LEASE`/`LEASE_TERMINATED` and names `decide_rent_renegotiation`; late rent docks standing via an idempotent application key | yes | yes | `decide_rent_renegotiation` / `pay` | source-verified |
| Caller-forged band/standing | not accepted: no tool takes a standing; `get_reputation` only reads state; `feeCents` echoed; `magnitude` clamped | yes | yes | n/a | source-verified |
| `get_drift_risk` with advertised `bufferM` | rejected by `validateToolArgs` as additional property before the handler — the agent is told its valid args but the description promised `bufferM` | validation is specific, but the tool promise is false | yes | omit bufferM; use `spray_field` label ticket | source-verified (static validation) |
| `respond_to_complaint` with no complaint | `UNKNOWN_NOTICE` with the complaintId | yes | yes | wait for a complaint / inspect alerts | source-verified |
| `respond_to_complaint` without cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` and `requiredCents` | yes | yes | borrow or wait | source-verified |
| `respond_to_complaint` with mismatched neighbour | `NEIGHBOUR_MISMATCH` with both ids | yes | yes | retry with recorded neighbour | source-verified |
| Lend/return recovery | `MACHINE_ON_LOAN` blocks duplicate lend; `UNKNOWN_LOAN` on unknown/reused loan; but the machine never leaves capacity (`onLoanTo` unread by scheduler), so there is no capacity consequence to recover from | yes for tool codes, no physical effect | yes | n/a | source-verified |

## Stage 5 verdict

Standing, distance, bearing and `sensitiveCrop` are disclosed in observation and through `get_community`; complaint alerts name `respond_to_complaint`; the main rejections are specific and non-destructive. The significant observability defects are the fabricated neutral bare-id score (OR-03), the rejected advertised `get_drift_risk.bufferM` (OR-08), the unmirrored reputation graph for non-community writers (OR-06), and the type-level omission of `standingLedger` (OR-10).

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Status tool discloses standing band | yes (`get_community` row band; observation standingLedger) | source-verified |
| Distance/bearing disclosed | yes (`externalities.neighbours`, `communityReport`, `get_drift_risk`) | source-verified |
| Next enabling tool disclosed | yes on complaint alerts / rejection payloads; not in `complaintChain` rows | source-verified |
| Hidden standing change | complaint/notification flows visible; direct non-community writers desync the graph | source-verified |
| Rejections specific and non-destructive | mostly yes; bare-id `get_reputation` is a silent wrong answer | source-verified |
| Retry/recovery path | `respond_to_complaint`, `get_community` re-query, `borrow_operating_line` hint | source-verified |
