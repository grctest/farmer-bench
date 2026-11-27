# Audit index — readiness-blind-spot farmer

**Lens:** do crew and herd readiness name the *exact* due chore, its due day, and the enabling tool (with alternatives when blocked)?
**Verdict:** **PARTIAL — seam confirmed (advisory-only readiness).** The observe tool is live and readiness is populated, but the `HerdCareObservation` carries only coarse reason strings; no due day and no enabling tool reach the agent. Crew readiness names standing duties but not an actionable due day/tool. Source-verified with live-caller chains; runtime-probed on the canonical `--seed 1` opening via direct `buildObservation` (no dispatcher round executed).

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain traced in current source.
- **Runtime-probed** = `node --experimental-strip-types` script (Bun shim) loaded the validated catalog, built the canonical opening via `buildStartingState`, and called `buildObservation(state, {seed:'1'})`. This is a *direct observation probe*, **not** a `farmbench run --seed 1` dispatcher probe; no `invokeTool` round was executed. No live model provider was used.
- Bun is not on PATH in this environment (`which bun` empty), so CLI dispatcher probes were not run. Nothing below claims one.

## Stage documents (one per Section 3 stage)
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Care status source](stage-02-care-status-source.md)
3. [stage-03 — Readiness in observation](stage-03-readiness-in-observation.md)
4. [stage-04 — Alternative paths](stage-04-alternative-paths.md)
5. [stage-05 — Crew readiness](stage-05-crew-readiness.md)
6. [stage-06 — Action](stage-06-action.md)
7. [stage-07 — Feedback](stage-07-feedback.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Cross-cutting design claims checked
- `lat.md/tools.md#Observations`: "Compact agent views … including a `readiness` view for delegation" and "per-herd care-due reasons" — the *reasons* are real; the due day/enabling tool are not.
- `lat.md/community-welfare.md#Animal care`: `careStatus` penalises feed/water/bedding gaps; verified at `src/farmbench/engine/care.ts#careStatus`.
- Scope guardrails honoured: no home-life/succession auditing, no unrelated tech trees.

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 2 High (herd readiness omits due day and enabling tool), 2 Medium (crew readiness lacks due day/tool; no readiness link to dispatcher alternatives), 1 Low (advisory-only confirmation).
