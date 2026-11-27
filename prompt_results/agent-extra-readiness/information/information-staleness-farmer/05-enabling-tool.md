# Stage 5 — Enabling tool

**Question:** does each alert name a callable tool that refreshes or replaces the stale item under `--seed 1`?

**Source-verified — yes for imagery, letters, consultations and recommendations.** `imageryAlerts` names `order_imagery` (`imagery.ts:369`), registered in `registry/imagery.ts#imageryToolEntries`. `lettersAlerts` names `manage_mail` (`letters.ts:453`), registered in `registry/letters.ts#lettersToolEntries`; its `open` response carries the `receive -> open -> route` prerequisite chain. `consultationAlerts` names the concrete recommending tool (e.g. `treat`/`change_plan` enabling tool, `consultation.ts:1264`) and `manage_consultation` is registered. `manureAlerts` names `manage_manure` or `file_report`. `get_advice` returns `enablingTool: 'get_advice'` with `STALE_ADVICE`.

All are in `TOOL_REGISTRY` (`registry.ts:125-158`) and dispatched by `runner/dispatcher.ts#findTool`. A stale price signal is resolved only by re-requesting advice (new `signalRef`), which is the same registered tool.

**Nuance:** an imagery alert names `order_imagery` but refreshing alone does not reapply a prescription — the agent must also call `apply_imagery_prescription`. The alert therefore names the first tool in a two-step chain, not the final decision. That is acceptable if the status read explains the chain; it currently does not.

**Verdict:** functional. **Fix (Low):** include the follow-up `apply_imagery_prescription` in the imagery alert message so the agent knows refresh alone is not a decision.
