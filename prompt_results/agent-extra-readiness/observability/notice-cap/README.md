# Notice cap and id-sort semantics - agent-readiness audit

Lens: notice truncation and id-sort semantics keep the agent's view stable and honest.

Persona: an AI agent playing a full 365-day season through the public tool
surface on a fixed seed (`--seed 1` in a normal run; this audit ran no season or
test because the operator brief limits compute). The question is whether notice
capping, sorting and counting are live, observable and honest - not whether the
farm is profitable.

**Verdict: READY-WITH-GAPS.** The engine-side slice is exactly 100, sorted by
UTF-16 code units, and reconciles `noticeCount = notices.length + noticesDropped`.
The provider prompt then re-trims that id-sorted list to its last 25 entries
without recording ids, enabling tools or updated counts, so the agent can see
`noticeCount: 100` beside 25 notices and no `noticesDropped` - and the 25 kept
are chosen by lexicographic id, not recency or actionability. Notices also carry
no severity, and advisory cold-exposure notices are preferentially kept over
persisted actionable ones.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | `get_observation` is registered at order 0, phase `*`, routed through the dispatcher; `mode:'delta'` is expressible. |
| 2 | Notice production | [02-notice-production.md](02-notice-production.md) | Notices are append-only state with no severity; three id strategies coexist and `stableNoticeId` has no production caller. |
| 3 | Cap mechanics | [03-cap-mechanics.md](03-cap-mechanics.md) | `MAX_OBSERVED_NOTICES = 100`, actionable-first with pond-only priority, passive fill, then id sort. |
| 4 | Id-sort semantics | [04-id-sort-semantics.md](04-id-sort-semantics.md) | Engine sort is stable and code-unit based; the prompt's `slice(-25)` turns it into an arbitrary, non-chronological cut. |
| 5 | Count integrity | [05-count-integrity.md](05-count-integrity.md) | Honest at the engine seam; broken by the prompt trim and by observability transforms. |
| 6 | Enabling-tool loss | [06-enabling-tool-loss.md](06-enabling-tool-loss.md) | No severity field; a dropped notice can carry the only next tool, and no cap preserves enabling tools. |
| 7 | Dedup | [07-dedup.md](07-dedup.md) | Recurring events fan out into suffixed twins; the twin check is opt-in and cannot see real events. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | The mechanic is live and the cap is guaranteed to bind in a season, but the prompt-side cap has no test or artifact. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked set:
**2 High, 5 Medium, 7 Low, 0 Critical.**

## Evidence labels

- **source-verified** - symbol read in this checkout with its live-caller chain.
- **committed-artifact** - a checked-in doc, test source or reference artifact.
- **runtime-probed** - none. The operator brief forbids running tests or season
  simulations, so no `--seed 1` dispatcher probe was run; every finding below is
  backed by a file/symbol pair plus its live-caller chain instead.

## How the static trace was done

1. Read the three named `lat.md` sections (`core-primitives#Identifiers`,
   `tools#Observations`, `runner-internals#Observation and result caching`) plus
   the rest of the non-test knowledge graph and root README.
2. Followed `buildObservation` -> `buildObservationTail` in
   `src/farmbench/engine/observe-views.ts`.
3. Followed the provider prompt path `buildDayPrompt` in
   `src/farmbench/providers/prompt.ts` and the dispatcher projection in
   `src/farmbench/runner/dispatcher.ts`.
4. Cross-checked id producers in `src/farmbench/core/ids.ts` against every
   `uniqueNoticeId`/`stableNoticeId` call site, and the enabling-tool map against
   the registry surface.
