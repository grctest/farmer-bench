# The information-staleness farmer

Audit of FarmBench agentic readiness through one narrow systems lens: **stale advice and imagery are flagged before expiry, with an enabling tool that refreshes them.**

Source of the audit prompt: `prompts/extra-prompts/information/05-information-staleness-farmer.md`.
Re-derived from the current tree on 2026-12-28. Runtime probes used a fixed seed (`--seed 1` / `seed: '1'`) through the public dispatcher surface.

## Verdict

**Pass — all six findings (F1–F6) are implemented and verified.** Refreshing an imagery reading retires its stale alert, a season of 27 satellite refreshes stays inside the retained-order cap, stale prescription refusals forward the enabling tool and reason, expired advice emits one stale observation alert, unknown retained advice sources no longer abort observation, and `get_field_status` publishes the per-field imagery block.

> Post-implementation status (2026-12-30): see [Implementation status](findings-and-fixes.md#implementation-status) and [post-implementation verification](verification.md#post-implementation-verification-2026-12-30). The original audit verdict below is preserved as the pre-fix record.

**Original audit verdict (2026-12-28): Partial pass — the staleness flagging and expiry gates are live, but the refresh lifecycle is defective.**

- Pre-expiry alerts fire on the published schedule (`IMAGERY_EXPIRY_WARNING_DAYS = 2`, `ADVICE_FRESHNESS_WARNING_DAYS = 2`) and name a callable tool (`order_imagery` / `get_advice`). Verified on seed 1.
- `infoNotExpired` is consulted live before a dated record is consumed (imagery prescription refused on the expiry day+1; stale advice read refused; stale equipment recommendation refused).
- Refreshing an item does **not** retire the old record: the old expired imagery order keeps emitting a stale alert forever (seed-1 probe), and `MAX_IMAGERY_ORDERS = 12` locks the agent out of further refreshes within one 365-day season (`order #13 → RECORD_CAP_EXCEEDED`).
- Expired advice reads produce duplicate observation alerts (the released test `an already-expired read appears once as the stale alert, not as pre-expiry` fails).
- The registry refusal for a stale imagery prescription drops the `enablingTool`/`reason` the engine computed.

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes

- `source-verified` — traced a symbol to its live caller chain in `src/`.
- `runtime-probed` — observed through the dispatcher with `seed: '1'` on 2026-12-28.
- `test-verified` — an existing unit test exercises the path (and its current pass/fail state).

## Report contents

- [verification.md](verification.md) — anchor table, evidence-class ledger and raw probe results
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [01-orientation.md](01-orientation.md) — observation and info reads
- [02-dating-primitives.md](02-dating-primitives.md) — `addInfoDays` / `offsetInfoDays`
- [03-expiry-check.md](03-expiry-check.md) — `infoNotExpired` gates
- [04-pre-expiry-imagery-alerts.md](04-pre-expiry-imagery-alerts.md) — `imageryAlerts`
- [05-enabling-tool.md](05-enabling-tool.md) — alert tool callability and refresh
- [06-advice-and-imagery.md](06-advice-and-imagery.md) — schedule parity
- [07-decision-effect.md](07-decision-effect.md) — effect on work orders / settlement
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed 365-day season evidence

## Design references read first

- `lat.md/information-programs.md#Information dating`
- `lat.md/crops.md#Precision imagery and decision support`
- `lat.md/information-programs.md#Advice and rumours`
