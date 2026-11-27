# Movement-certificate farmer — agent readiness v6

## Overall verdict

**Partially functional.** Movement logging, certificate issuance, arrival/reportable standstills and the authoritative sale gate are wired to real state. The compliance premise is weakened because the bounded movement ledger can drop the original purchase record and convert a purchased herd to self-certifying, caller-supplied certificate IDs are accepted, and verification consumes stored audit flags rather than sampling movement records. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — paperwork moves cash-blocking state, but evidence durability and verification sampling are weak.
- Economic result: Not verifiable — no fixed-seed 365-day run executed; committed artifacts carry no movement-compliance band.

## Scope

One narrow strategy: logging arrivals, departures and pasture moves, issuing certificates before sales and respecting caps/standstills over 365 days. Out of scope: disease response, breeding, feeding and price strategy (prompt section 5).

## Method and evidence

Read `prompts/74-movement-certificate-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas/fallbacks → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior reports used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Logging and certificates | Partially functional | [stage-2-logging-and-certificates.md](stage-2-logging-and-certificates.md) |
| 3 Arrival discipline | Partially functional | [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) |
| 4 Standstill and quarantine | Partially functional | [stage-4-standstill-and-quarantine.md](stage-4-standstill-and-quarantine.md) |
| 5 Verification | Partially functional | [stage-5-verification.md](stage-5-verification.md) |
| 6 Sale interplay | Partially functional | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **MV-01 (High):** `appendHerdMovement` slices to the last 256 records; once the original `purchase` record ages out, `certificateForHerd` returns `CERT-NATIVE-*` and the herd becomes self-certifying (`src/farmbench/engine/livestock-movements.ts:78,268-275`).
- **MV-02 (Medium):** `issueMovementCertificate` accepts caller `certificateId` and `movementFollowup` forwards it.
- **MV-03 (Medium):** verification reads `chainAuditReport(state).summary` flags; no public check samples `herd.movements`.
- **MV-04 (Low):** `MOVEMENT_RECORD_CAP` has no live caller while `HERD_MOVEMENT_CAP` is authoritative.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
