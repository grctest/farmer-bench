# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail
safely, and a fixed-seed 365-day run can reach terminal state without harness
faults. Report technical support and economic viability separately; neither
generic reference profitability nor one seed establishes entity profitability.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Second cycle / standing persistence | Standing has no annual reset: `scenario.ts` seeds 50 only at opening (752–765); `adjustNeighbourStanding` carries it forward; `assertStandingReloadRoundTrip` proves the value and its multiplier survive snapshot reload (`invariants-standing-reload.ts` 22–91). A season-2 complaint starts from season-1 standing | source-verified |
| Repeatable complaint loop | `file_complaint` is replay-safe by deterministic `recordKey` (`complaintRecordId`, community.ts 621–634; registry 1656–1678); `respond_to_complaint` consumes the record once (671–695); every spray drift complaint has a unique `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` id (`crop-interventions.ts` 412–434) | source-verified |
| Guard paths fail safely | Unknown neighbour → `UNKNOWN_NEIGHBOUR` with unchanged state (registry 1626–1628, 892–906); invalid kind → `VALIDATION_ERROR` with `validKinds` (1630–1638); non-finite delta → `RangeError` (`community.ts` 553–555, `reputation.ts` 206–208); out-of-range persisted standing rejected by `assertCommunity` | source-verified |
| No trade channel guard | `trade_with_neighbour` refuses `water_body` with `INVALID_COUNTERPARTY` + `enablingTool: 'get_community'` (registry 895–906): a guard path, non-destructive, not a harness fault | source-verified |
| Fixed-seed dispatcher probe | Skipped per operator instruction. Runtime behavior not re-probed; no claim of a successful 365-day run is made | not re-probed |
| Technical support | All static gates for the creek's loop (exposure, reachability, mutation, NAV inclusion, observation invariants) are present in current source | source-verified |
| Economic viability | Only settled economic effect is NAV standing line: `(standing − 50) × 400` cents per neighbour (`scoring.ts` 414, 629–653). Magnitude-1 complaint debit of 12 → ≈ −4,800 cents NAV; on-time equipment return +5 → ≈ +2,000 cents. No cash revenue/expense from trading with the creek; no service fee keyed on creek standing | source-derived arithmetic |
| Entity economics not established | One seed (or none) does not establish profitability; the creek is a relationship/conduct channel, not a revenue enterprise. The scenario `nuisance-complaint-year` (`scenario-library.ts` 190–197) is catalog-committed, not a runtime result here | committed-artifact |

## Complete trace

- **Public tool/action + exact schema:** full creek loop —
  `get_community`/`get_reputation`/`get_drift_risk` (reads) →
  `file_complaint` (write) → `get_reputation` (verify) →
  `respond_to_complaint` or `share_equipment`/`return_equipment` (recover) →
  `get_community`/`buildObservation` (confirm) → scored NAV at year end.
- **Registration/availability predicate:** earlier stages; all tools provider-visible, no hidden state gate on the creek path.
- **Handler / engine mutation / Night caller:** stages 3–4; Night
  `applyCommunityComplaintEvents` continues to apply world complaints in
  season 2.
- **Persisted state/invariants:** standing, graph key, complaint records,
  ledger; validated on every tick and on snapshot reload.
- **Observation/alert:** `communityReport`, `communityAlerts`,
  `buildObservation` (with NCR-A4 caveat).
- **Ledger/NAV settlement:** `scoring.ts#scoreFarmRun`; NAV consequence
  source-derived above.
- **Evidence class:** technical support source-verified; economic arithmetic
  source-derived; runtime success not re-probed.

## Assessment

**Partial (runtime not re-probed).** A second season is statically supported:
standing persists across year boundaries, complaint writes are replay-safe,
guard paths return specific non-destructive codes, and the invariant hub runs
on every tick. The 365-day dispatcher path is **not** claimed as probed.
Economically, the creek has a bounded, source-derived NAV effect (400 cents per
standing point) but no direct trade revenue; entity profitability is not
established by any single seed and is not claimed here.

### Positive and negative regression scenarios (source-defined, not executed)

- **Positive (technical):** open `nuisance-complaint-year`, call
  `file_complaint(neighbourId='neighbour-creek', kind='runoff', magnitude=1)`,
  verify `get_reputation('neighbour:neighbour-creek').standing` drops by 12 and
  scored NAV drops ≈ 4,800 cents; replay the same call and verify
  `appliedStandingDelta: 0`; end the day through Night and verify standing and
  complaint record survive `assertStateInvariants`.
- **Negative (technical):** call `file_complaint` with an unknown neighbour id
  and verify `UNKNOWN_NEIGHBOUR` with unchanged state; call
  `trade_with_neighbour(neighbourId='neighbour-creek')` and verify
  `INVALID_COUNTERPARTY` (no cash/inventory moves); set a non-finite standing
  delta and verify `RangeError`.
