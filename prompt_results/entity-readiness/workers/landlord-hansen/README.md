# Landlord Hansen (named lessor) — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: High — High — (High) — Named-lessor standing drives leases/NAV but not the negotiation opening.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`landlords.json`, `lease-shared.ts`, `reputation.ts`).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; `landlord-hansen` is the named lessor of 40 acres behind `LeaseAgreement.landlordId`; agent discovers it, renews/renegotiates the lease and checks standing consequences.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence: **source-verified** direct reads of current `src/`; runtime **not re-probed**; prior reports **historical**/**committed-artifact** leads only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-1-identity-and-catalog.md` | Fully functional |
| 2 Discovery and interaction | `stage-2-discovery-and-interaction.md` | Mostly functional |
| 3 Standing and effect | `stage-3-standing-and-effect.md` | Partially functional |
| 4 Spatial and setback interaction | `stage-4-spatial-and-setback.md` | Partially functional |
| 5 Reputation consequences | `stage-5-reputation-consequences.md` | Mostly functional |
| 6 Observation and alerts | `stage-6-observation-and-alerts.md` | Mostly functional |
| 7 Failure modes and recovery | `stage-7-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants, repeatability | `stage-8-profit-invariants-repeatability.md` | Not verifiable (source-only) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| LH-01 | High | Named-lessor standing drives leases/NAV but `open_negotiation` reads the generic `COUNTERPARTY.landlord` key |
| LH-02 | Medium | Named-lease clawback is cash-capped and coarsely triggered (zero cash → no-op) |
| NB-01 | Medium | Generic `trade_with_neighbour` accepts non-commercial neighbour kinds |
| NB-02 | Low | Drift exposure for sensitive/water/town neighbours is unconditional |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed / NAV claim misleading |

## Now-fixed items

None. All five still reproduce against current source. See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: High — High — (High) — Named-lessor standing drives leases/NAV but not the negotiation opening.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `LH-01` — High — High — (High) — Named-lessor standing drives leases/NAV but not the negotiation opening
- `LH-02` — Medium — Medium — (Medium) — Named lease clawback is cash-capped and coarsely triggered
- `NB-03` — Low — Low — (Low) — NAV prices neighbour standing but donated points undisclosed

Resolved since the prior audit:

- `NB-01` — **Resolved:** `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds`
- `NB-02` — **Resolved:** drift exposure is now kind/bounded by `neighbourWithinDriftDistance` and `DRIFT_KIND_MAX_DISTANCE_KM` (`community.ts:576-611`), with `driftExposureForPlacement` (`apiary-quality.ts:740`) and `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (`certifications.ts:303`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
