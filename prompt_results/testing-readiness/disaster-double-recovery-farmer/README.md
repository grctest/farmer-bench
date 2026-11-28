# Disaster-double-recovery farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/38-disaster-double-recovery-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona that claims crop insurance, disaster aid and event-response credit for the same hail/flood loss. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol/call sites.
- **runtime-probed** — provider-free probe executed this pass (none run; conclusions source-traced).
- **committed-artifact** — fix confirmed from git history.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `information-programs#Insurance` / `#Insolvency and support`, `events-markets#Event magnitude and breadth`, `crops#Planting timing and weather losses`, `scoring#Failure attribution`.
2. Re-read every §4 symbol plus a fresh cross-source search for a shared recovery ceiling and the response-score caller.
3. Re-checked every prior finding against current source.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict |
|---|---|---|---|---|
| 1 | Apply hail/frost/heat damage per claim | damage once | pure helpers; single tick-side call | guarded |
| 2 | Stack indemnity + aid + response | recovery ceiling | no shared cross-program cap found | unguarded |
| 3 | Reuse documents across programs | aid documents | aid checks own event/notice/docs/acre cap | guarded |
| 4 | Compound hail/flood magnitude | event loss bound | magnitude ≤1, compound ≤2 | guarded |
| 5 | Max response score | response advisory | no cash mint, but hardcoded `severity:'high'` | partially guarded |

## Summary

Both substantive findings from the prior pass are **still open**: no shared cross-program recovery ceiling exists (High), and `respond_to_incident` hardcodes `severity:'high'` when scoring (Medium). Per-program caps, aid prerequisites, event bounds and the advisory-only response do hold. **Neither was fixed since the prior pass.** Note retained: an older "scoreEventResponse has no callers" claim is stale — the caller at `emergency-response.ts` exists and must not be re-reported.

## Files

- `README.md` — this document.
- `damage-once.md`, `recovery-ceiling.md`, `aid-documents.md`, `event-loss-bound.md`, `response-advisory.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.
