# Stage: character budget and floor

Whether truncation respects the 12,000-character default budget and the
4,000-character usable floor, and whether it fails closed only on genuine
overflow.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Default budget | none | n/a | `buildDayPrompt` default arg | none | none | none | 12,000 chars | none | `src/farmbench/providers/prompt.ts:492-499` | source-verified |
| Usable floor | none | n/a | `runProviderDay` | none | none | none | 4,000 char floor | none | `src/farmbench/providers/session.ts:256,400,570-590` | source-verified |
| Trim ladder | none | n/a | `trimSteps` loop | none | none | none | bounded sections | none | `src/farmbench/providers/prompt.ts:684-868` | source-verified |
| Floor cut | none | n/a | `truncatePromptToFloor` | none | none | none | marker + critical payload | none | `src/farmbench/providers/prompt.ts:373-479,869-892` | source-verified |
| Overflow flag | none | n/a | window record | none | none | none | `overflow: estimatedChars > maxPromptChars && !truncated` | none | `src/farmbench/providers/prompt.ts:912` | source-verified |

## Trace

- **Budget:** `maxPromptChars = maxObservationChars - toolSchemaChars - outputReserveChars`
  (`prompt.ts:668-676`), so native schema cost and completion reserve are
  subtracted before the observation body is sized.
- **Trim ladder:** notices → alerts → transcript → postings → events →
  infrastructure → externalities → activity → tool-transcript → opportunities →
  weather → reputation → yesterday (`prompt.ts:688-859`), stopping as soon as the
  rendered prompt fits.
- **Floor:** the session computes `floorChars` from `minPromptChars ?? MIN_USABLE_PROMPT_CHARS`
  and passes it to `buildDayPrompt` (`session.ts:400,570-590`). When the prompt
  is still too large, `truncatePromptToFloor` keeps the marker plus critical
  alerts, enabling tools and nearest deadlines, and returns `null` only if even
  the floor payload cannot fit (`prompt.ts:475-478`). `null` leaves `overflow`
  true and the day reports context overflow rather than calling a provider with
  an empty prompt.
- **Observability interaction:** `applyObservability` runs before ranking
  (`prompt.ts:530-533`); `unobservableCriticalAlerts` records critical alerts
  removed by a reduced level with `presentInPrompt: false`
  (`prompt.ts:534-551`), so a fidelity gap is not advertised as a present remedy.

## Conclusion

Fully functional by source reading. The 12,000/4,000 budgets are wired, the
trim ladder is ordered, and genuine overflow is the only path that yields
`overflow: true`.
