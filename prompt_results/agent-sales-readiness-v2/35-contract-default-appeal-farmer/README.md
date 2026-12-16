# Contract default and appeal — agent-readiness audit

Lens: defaults take a 50% haircut and blacklist the buyer; appeal must clear markers. Persona: an AI
agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: NOT-READY.** The default→haircut→blacklist→appeal loop exists and is internally
consistent, but its trigger (`buyerDefaultKey` in `programsState.applications`) is written by no
ordinary workflow, so an agent cannot reach a buyer default in a season. The only reachable blacklist
is the score-band one caused by seller shortfalls, and that one has no appeal path.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Markers/standing readably exposed; no writer. |
| 2 | Collection | [02-collection.md](02-collection.md) | Haircut branch live only with the marker. |
| 3 | Haircut and delay | [03-haircut-and-delay.md](03-haircut-and-delay.md) | 50% haircut; 30-day delay is dead (0 recovery). |
| 4 | Blacklist | [04-blacklist.md](04-blacklist.md) | Marker blacklists; marker never written. |
| 5 | Reputation | [05-reputation.md](05-reputation.md) | Default hit observable; band blacklist possible. |
| 6 | Appeal gate | [06-appeal-gate.md](06-appeal-gate.md) | Evidence gate real; always grants. |
| 7 | Probe | [07-probe.md](07-probe.md) | With/without appeal comparison is unreachable. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | No seasonal default event exists. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
