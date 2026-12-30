# The processing-and-auction-market farmer

Audit of `prompts/scenario-prompts/73-processing-auction-market-farmer.md`, re-derived from current source on 2026-12-29. Scope: cull-and-meat outlet routing (processor slots vs. live auction) over a 365-day season through the public tool surface. Breeding, feeding, health programmes and finished-goods processing are out of scope except where an outlet decision reads them.

## Verdict

**Partially functional** — the outlet loop (orientation → processor → auction → sale gates → weight advice → settlement → NAV) is wired end to end in current source, but processor capacity is not reserved per pickup day and one processor outlet (`sell_product channel=processor`) bypasses capacity entirely (PA-01, PA-02).

- Technical support: **supported with two Medium defects** — every named symbol resolves and has a live caller on the main path; `send_to_processing` future-day reservations are recorded against the current day, and `sell_product` processor pickups are never capacity-checked (`PA-01`, `PA-02`).
- Economic result: **not re-probed** — no fixed-seed 365-day dispatcher probe was authorised or executed, so persona profitability is not claimed. The arithmetic that would decide profitability is source-verified only.

## Evidence classes

| Class | Use in this pass |
|---|---|
| **source-verified** | All findings and trace rows below, read directly from current `src/` and `lat.md/` on 2026-12-29. |
| **committed-artifact** | Design intent only (`lat.md/` docs, `CHANGELOG.md`); never treated as proof of current behaviour. |
| **runtime-probed** | None. No dispatcher probe, no `bun test`, no model provider was run. |
| **historical** | Prior audit notes supplied in the prompt; used only as leads and re-checked against source. |

Seed / ruleset / opening state / horizon: no runtime evidence was produced, so no seed-bound claim is made. Any future probe for this persona must record seed, ruleset, opening scenario and 365-day horizon explicitly.

## Report contents

- [01-orientation.md](01-orientation.md) — discovery via `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements`, `manage_markets action=weight`.
- [02-processor-path.md](02-processor-path.md) — `send_to_processing` and `manage_livestock action=processor_delivery`.
- [03-auction-path.md](03-auction-path.md) — `manage_livestock action=auction`.
- [04-sale-gates.md](04-sale-gates.md) — all-outlet gate parity, rollback, enabling tools.
- [05-weight-advice.md](05-weight-advice.md) — `manage_markets action=weight` aliases and `weightKg`.
- [06-settlement.md](06-settlement.md) — receivables, pickups, inventory lots, fees, ledger, NAV.
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md) — second-cycle and terminal-state assessment.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — anchor and caller verification matrix.

## Method

- Read all non-test Markdown under `lat.md/` (excluding `tests/` and `.cache/`), root `README.md` and `CHANGELOG.md`; cross-checked every symbol against current source.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night scheduler → observation → ledger/NAV → invariants.
- `plans/`, `deferred/`, `bun test`, the full check chain and a live model provider were not used. No source, tests, catalogs, configuration or `lat.md/` files were modified.
