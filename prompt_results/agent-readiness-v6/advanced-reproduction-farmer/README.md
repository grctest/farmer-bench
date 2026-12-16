# Advanced-reproduction farmer — agent readiness audit (v6)

**Persona:** assisted-breeding technician. Edge is conception: sync protocols, timed AI at Night, embryo transfer.
**Assigned prompt:** `prompts/scenario-prompts/70-advanced-reproduction-farmer.md`

**Verdict: Partially functional.**
- Technical support: protocol booking, Night AI resolution and embryo transfer are registered, paid, seeded and persisted. But timed AI never receives a sire/semen/nitrogen selection, the 8-protocol cap is lifetime, embryo transfer skips readiness, and the donor trail is one-sided.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `advancedReproductionToolEntries` → `advanced-reproduction.ts` → Night `advanceReproductionNight` (from `labor-system.ts:532`) → gestation/birth → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Protocol booking | partially functional | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 | Timed AI | partially functional | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 | Embryo transfer | partially functional | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 | Alerts | fully functional | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 | Calving | partially functional | [stage-6-calving.md](stage-6-calving.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| AR-1 | Medium | Timed AI never receives a sire/semen/nitrogen selection: the Night caller passes no `insemination`, so `syncProtocolSireSelection` always takes defaults | `src/farmbench/engine/labor-system.ts:532`, `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`, `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection` |
| AR-2 | Medium | The 8-protocol cap is lifetime because completed protocol records are never pruned | `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`, `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` (`maxSyncProtocols: 8`) |
| AR-3 | Medium | `transferEmbryo` skips the age/condition breeding-readiness check that natural/AI breeding uses | `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` |
| AR-4 | Low | Embryo transfers are unbounded and the donor trail is one-sided (record stored only on the recipient) | `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` |
| AR-5 | Low | The ET forecast row clamps `dueDay` to day 365 of the same year | `src/farmbench/engine/advanced-reproduction.ts` (line 460) |

Not reproducible now: `protocolId`/`donorHerdId`/`recipientHerdId` are in the provider key tables, and `scheduleSyncProtocol` rolls `aiDay` into the next year. See [verification.md](verification.md).
