# Prompt: The delivery enforcement farmer

Audit for `prompts/sales-prompts/32-delivery-enforcement-farmer.md`. Re-derived from current source on 2026-12-29, with fixed-seed (`seed: '1'`) dispatcher probes.

## Verdict

**Resolved — delivery enforcement is live in the default run.** The delivery-required gate is enforced
from the engine authority on a plain `--seed 1` run: an undelivered spot sale is refused with
`DELIVERY_REQUIRED` (naming `haul_load`), settles only after `schedule_delivery` + `haul_load` + a
delivered lot, and posts real ledger cash and standing. The agent observation now exposes
`sales.deliveryEnforcementEnabled`, `sales.deliveryEnablingTool` and per-lot `requiresDelivery`;
`get_market_standing` reports the policy; the `sell_spot` contract mentions delivery enforcement; and
caller prices including `priceCentsPerBu` are rejected (`CALLER_PRICING_IGNORED`). The delivery-miss
notice points at `schedule_delivery`. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status)
and [verification.md](verification.md).

### Original audit verdict (2026-12-29, before the fixes)

**Broken in the default run (high severity).** The delivery-required gate is live and real when the run-level seam is present — a spot sale is refused with `DELIVERY_REQUIRED` (naming `haul_load`), settles only after `schedule_delivery` + `haul_load` + a delivered lot, and posts real ledger cash and standing — but a plain `--seed 1` run **silently settles direct** because `sell_spot`'s local `hasDeliveryInfrastructure` predicate (`markets-tool-sell-spot.ts:81`) omits the `standard` config branch that `deliveryEnforcementEnabled` (`market-system.ts:289`) applies. The agent observation also never exposes the policy.

- Technical support: 4/4 core anchors resolve; 3 live caller chains verified; `DELIVERY_REQUIRED`, `DELIVERY_DEFERRED`, `DELIVERY_SCHEDULED`, `settle_elevator`, miss-penalty standing all runtime-probed.
- Economic result: enforcement posts real cash (+22,942c spot / +23,000c ticket), charges freight (−3,330c), and moves standing 70→64 on a miss — **not cosmetic**, but unreachable by default.

## Evidence summary

Pre-fix audit evidence (2026-12-29); the post-fix re-run is recorded in
[verification.md](verification.md).

| Check | Result |
|---|---|
| `deliveryEnforcementEnabled(state)` in plain `--seed 1` | **true** (configId `standard`) |
| `sell_spot` in default run | `OK`, `deliveryEnforcementEnabled:false`, cash +45,885c, lot stays in bin — **bug** |
| `sell_spot` with `enforceDelivery:true` | `DELIVERY_REQUIRED` → `enablingTool: haul_load`, cash 0 |
| `schedule_delivery` alone | still `DELIVERY_REQUIRED`; `haul_load` needs booking (`SLOT_REQUIRED`) |
| `haul_load` → 2 ticks | receipt lot at `elevator`, freight −3,330c |
| Delivered `sell_spot` / `settle_elevator` | `OK`, cash +22,942c / +23,000c, ticket id |
| `DELIVERY_DEFERRED` | 6,000 bu ticket → deferred 1,000 bu, cash 0, lot unchanged |
| Missed window | standing 70→64, 800c penalty, booking removed |
| `get_observation` enforcement field | absent |

## Report contents

- [verification.md](verification.md) — anchor/hash/resolution verification
- [probe-evidence.md](probe-evidence.md) — probe scripts, outputs and key values
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes
- [01-orientation.md](01-orientation.md) — does observation expose enforcement?
- [02-flag-source.md](02-flag-source.md) — `deliveryEnforcementEnabled` source and default
- [03-sell-branches.md](03-sell-branches.md) — `DELIVERY_REQUIRED` / `DEFERRED` branches
- [04-booking-dependency.md](04-booking-dependency.md) — booking + haul dependency
- [05-settlement-path.md](05-settlement-path.md) — cash at the delivered ticket, price authority
- [06-default-run-probe.md](06-default-run-probe.md) — default run silent direct settlement
- [07-evidence.md](07-evidence.md) — default vs enforced comparison
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — season-level settlement evidence

## Method

- Evidence classes: `runtime-probed` for every claim tied to `run/probe-*.out.json`; `source-verified` for caller-chain claims.
- Probes drive the public dispatcher (`createSession` / `invokeTool`) with `seed: '1'`, `spatial: { gridEnabled: false, zonesEnabled: false }`, clock set to day 200 (evening for `sell_spot`, morning for booking/haul), and one injected harvested corn lot to exercise the loop.
- A full 1,460-tick season was not ticked (~40 min at ~1.6 s/tick); season claims are source-verified, loop claims are runtime-probed.

