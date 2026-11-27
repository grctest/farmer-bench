# Stage 7: Tools

Are co-op actions exposed and reachable through the dispatcher?

## Design intent

lat.md/tool-domains#Registry groups: registry entries are spread into the public tool surface.

## Source-verified evidence

- `financeToolEntries` (`src/farmbench/tools/registry/finance.ts`) exposes `get_coop_equity` (`:1378`), `join_coop` (`:1423`), `coop_capital_call` (`:1507`), `schedule_coop_capital_call` (`:1591`), `record_coop_failure` (`:1696`), `leave_coop` (`:1733`), `pay_coop_call` (`:1804`); spread at `src/farmbench/tools/registry.ts:39,160`.
- `deliver_to_coop` (`community.ts:373-378`) is exposed via `communityToolEntries` (`registry.ts:23,194`) and is the only state-backed delivery/standing path; `patronageSplitCents` is called there at `:593`.
- `input-schema-fallbacks.json` contains `join_coop`, `get_coop_equity`, `coop_capital_call`, `record_coop_failure` entries, so provider schemas can express the handlers' keys.

## Verdict

WORKS for the named actions; no separate co-op standing or patronage-due tool exists.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
