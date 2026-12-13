# Verification

## Method

1. Read the named docs: `events-markets.md` (Events, Event magnitude and
   breadth), `runner-scripts.md` (Emergency response playbooks),
   `environmental-systems.md` (Worker safety), `finance.md` and
   `finance-night.md` (Night settlement), plus `README.md` and `CHANGELOG.md`.
2. Re-derived from source first: `src/farmbench/engine/emergency-response.ts`
   (read in full), `src/farmbench/tools/registry/emergency-response.ts`,
   `src/farmbench/engine/events.ts` (event staging, `openIncident` handoff,
   `scoreEventResponse`, `activeHazardCount`), and
   `src/farmbench/engine/infrastructure-assets.ts` (flood exposure and
   protection consumption).
3. Checked every named symbol for callers and both success and rejection
   branches.

## Evidence classes

| Claim | Class |
| --- | --- |
| Playbooks, handlers, Night wiring, once-keys, status transitions | source-verified |
| Asset protection flags consumed by flood exposure | source-verified |
| Any runtime outcome or profitability | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-113`, standard ruleset, standard
opening, 365 days) is declared for a future probe, not executed.

## Environment

- No EIO was encountered.
- `rg` is unavailable; the built-in grep tool was used.
- `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  and `navigation.md` are absent from this checkout's `lat.md/`; treated as the
  post-remediation doc set.

## Scope

Agentic farming operations only; no source, test, catalog, config or `lat.md/`
file was modified.
