# Advanced-reproduction farmer — agent readiness v6

## Overall verdict

**Partially functional.** Sync-protocol booking, Night timed AI, seeded embryo transfer and assisted calving reach real herd state through the current public registry. The narrow tech tree is weakened by a schema/alias mismatch that rejects the canonical `donorId`/`recipientId` keys, donor-side transfer records that are never written, colliding per-day transfer IDs, advisory-only genetics helpers and a calving-date readout that ignores assisted conceptions. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — core loop is wired; several advertised seams are dead or misleading.
- Economic result: Not verifiable — no fixed-seed 365-day run was executed; committed artifacts do not carry an assisted-reproduction band.

## Scope

One narrow strategy: an assisted-breeding technician booking one paid sync protocol per breedable herd, resolving timed AI at Night, transferring embryos donor→recipient and tracking pending AI to calving over 365 days. Out of scope: index-based mate selection, natural service, pregnancy-check scheduling and marketing (prompt section 5).

## Method and evidence

Read `prompts/70-advanced-reproduction-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced `TOOL_REGISTRY` → schemas/fallbacks/aliases → dispatcher validation → handlers → engine → Night passes → observation → ledger/scoring → invariants. Prior `agent-readiness*/` material was used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Protocol booking | Partially functional | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 Timed AI | Partially functional | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 Embryo transfer | Partially functional | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 Alerts | Partially functional | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 Calving | Partially functional | [stage-6-calving.md](stage-6-calving.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **AR-01 (High):** `transfer_embryo` handler ignores canonical `donorId`/`recipientId` keys that its schema and alias table admit (`src/farmbench/tools/registry/advanced-reproduction.ts:57-62`).
- **AR-02 (Medium):** embryo-transfer records are written only on the recipient herd; donor accounting is absent (`src/farmbench/engine/advanced-reproduction.ts:326-352`).
- **AR-03 (Medium):** transfer IDs `ET-{year}-{day}-{n}` collide across recipients on the same day (`src/farmbench/engine/advanced-reproduction.ts:312-319`).
- **AR-04 (Medium):** `syncProtocolSireSelection`/`syncProtocolConception` have no live caller outside the same file.
- **AR-05 (Medium):** `get_herd_status.calvingDue` reads only `BREED-*` scheduled parturitions; assisted conceptions never create one.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
