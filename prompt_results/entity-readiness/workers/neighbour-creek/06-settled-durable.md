# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and
snapshots survive the next tick, phase and year boundary; scoring includes the
relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| NAV includes creek standing | `scoring.ts#environmentalQualityBreakdown` standing loop (629–653) iterates every `state.neighbours` (including the creek) and books `(pricedStanding − 50) × STANDING_CENTS_PER_POINT`, constant 400 (414), neutral 50 (412) | source-verified |
| Donated standing neutralized; complaint losses price | `scoring.ts` 637–649 subtracts `donationStandingPoints` capped by standing; the creek is ineligible for donations (`DONATION_COUNTERPARTY_KINDS`), so its standing is entirely complaint/equipment-derived | source-verified |
| Landlord standing is a separate resolved key | `scoring.ts` 655–659 uses `getReputationScore(state, landlordReputationKey(state))` — resolved since prior audit, not a creek concern | source-verified (resolved) |
| Cash posts once, replay-safe | `respond_to_complaint` → `applyCashLedger` (`registry/community.ts` 188–212, 1849–1862) posts one `repairs` debit + `cash` credit; the complaint record is consumed so a retry cannot restore twice (671–695) | source-verified |
| Invariants on every tick | `tick.ts#runTick` (83–120) calls `assertStateInvariants(current)` (117); `assertCommunity` validates unique id, boolean `waterBody`, integer 0..100 standing, complaint bounds (`invariants-community.ts` 17–66); `assertReputation` validates graph records (199–232) | source-verified |
| Standing/score survive snapshot reload | `invariants-standing-reload.ts#assertStandingReloadRoundTrip` (22–91) compares sorted neighbour ids/standing, `communityStandingMultiplier`, reputation keys and scores before/after `canonicalStringify`/`parsePersistedState`; wired into the invariant hub (`invariants.ts` 113) | source-verified |
| Night complaint settlement persists | `finance-system.ts` 159 → `communityComplaintsNight` → `applyCommunityComplaintEvents` writes standing + complaint records + notices into the returned state; `tick.ts` validates it | source-verified |
| Year boundary | Standing has no seasonal reset: `createNeighbourState` seeds 50 only at opening (`scenario.ts` 752–765); no code resets `neighbours[].standing` at a year rollover. A debit in year N persists into N+1 | source-verified |
| Ledger single-posting | `applyCashLedger` derives `finance.cashCents` from the posted ledger via `accountBalanceCents` (registry 196–211), so cash cannot be posted twice for one mitigation | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `file_complaint`,
  `respond_to_complaint`, `share_equipment`/`return_equipment` (the cash and
  standing writers relevant to the creek).
- **Registration/availability predicate:** as earlier stages.
- **Handler / engine mutation:** standing + reputation mirror (stage 3);
  mitigation cash ledger (registry 1849–1862).
- **Scheduler/Night caller:** `finance-system.ts` 159 night chain.
- **Persisted state/invariants:** `neighbours[]`,
  `reputation.counterparties['neighbour:neighbour-creek']`, ledger; validated
  by `assertCommunity`, `assertReputation`, `assertStandingReloadRoundTrip`.
- **Observation/alert:** `communityReport.pricedStanding`, `communityConduct`
  (`observe-views.ts` 2149), `externalities.environmentalQuality.standingCents`
  (`observe.ts` type 3198–3205).
- **Ledger/NAV settlement:** `scoring.ts#scoreFarmRun` consumes
  `environmentalQuality.totalCents` (which includes `standingCents`) into the
  scored NAV; no separate receivable is created for a neighbour complaint.
- **Exact source symbols:** `scoring.ts#STANDING_CENTS_PER_POINT`,
  `#environmentalQualityBreakdown`; `state/invariants-community.ts#assertCommunity`,
  `#assertReputation`; `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip`;
  `tick.ts#runTick`.
- **Evidence class:** source-verified; no runtime snapshot/tick probe.

## Assessment

**Pass.** The creek is included in scored NAV through persisted standing, the
reputation key and neighbour row survive tick and reload checks, cash for a
complaint response posts once, and no seasonal reset erases standing. This is a
static guarantee; actual 365-day terminal state was not probed.
