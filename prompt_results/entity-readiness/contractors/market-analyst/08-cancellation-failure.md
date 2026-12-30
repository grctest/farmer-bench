# Stage 8 — Cancellation, penalties and failure modes

## Question

Does cancelling or failing a request have a defined non-destructive outcome?
Are rejection codes (insufficient cash, wrong phase, stale topic, duplicate
request) specific and recoverable? Is there no path that charges the fee while
dropping the report? Do guards leave cash and NAV intact?

## Result

Gate **Recoverable: pass** for the coded rejections. Gate **Settled: minimal**
(no cancel path, and one eviction path can charge then drop the report, F3).
Evidence class: `source-verified`.

### Rejection codes (all before any ledger write)

| Situation | Code | Data / recovery |
|---|---|---|
| Unsupported topic | `INVALID_TOPIC` | `supported` list, `sourceId`, `topic` |
| Unknown source id | `UNKNOWN_ID` | `available` list |
| Crop-scoped topic with unknown crop | `UNKNOWN_CROP` | `available` price-profile crops |
| Same source/topic/day (and subject) again | `DUPLICATE_ADVICE_REQUEST` | `requestKey`, `sourceId`, `topic` |
| Fee above cash | `INSUFFICIENT_FUNDS` | `enablingTool: 'borrow_operating_line'`, `requiredCents`, `publishedCostCents` |
| Owner-hour cap | `NO_OPERATOR` | `workedHoursToday`, `requestedHours`, `limitHours: 16` |
| Expired read / expired signal | `STALE_ADVICE` | `expiresAt` / `reason`, `enablingTool: 'get_advice'` |
| Unknown signal reference | `UNKNOWN_ID` | `signalRef`, `reason` |
| Signal from wrong crop | `ADVICE_SUBJECT_MISMATCH` (in `rejectionCode`) | `crop`, `signalSubjectId`, `signalRef` |
| Caller-supplied economics / unknown args | `VALIDATION_ERROR` | `issues`, `unsupportedArgs` (closed schema) |
| Wrong phase | `PHASE_NOT_ALLOWED` | `declaredPhase: '*'` — never fires for `get_advice` |

Every guard returns `state` unchanged (the input state reference), so cash,
ledger and NAV are untouched on rejection.

### Cancellation

- There is no cancel/refund tool for an advice request in the registry. A
  purchased read is irrevocable and delivers automatically at `dueAt`.
- That is a defined *non-destructive* outcome in the sense that a failed
  request never costs money, but an agent that changes its mind cannot cancel
  after paying.

### Charge-then-drop risk

- `pendingAdviceRequests` is appended and sliced to `MAX_PENDING_ADVICE = 24`
  (`info-advice.ts`). When 24 requests are already pending, the oldest is
  evicted even though its 50,000 ¢ fee was already posted. The report is never
  delivered and no refund is issued. See F3.
- `adviceReads` (`MAX_ADVICE_READS = 16`) also evicts the oldest retained
  read, but the delivered signal is retained separately (24-entry
  `deliveredSignals` map) and the decision path does not re-read
  `adviceReads`.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Specific rejection codes | `info-advice.ts` return branches | source-verified | pass |
| Codes are recoverable & non-destructive | state returned unchanged; enabling tools named | source-verified | pass |
| No path charges while dropping the report | pending cap eviction | source-verified | **fail at cap (F3)** |
| Wrong-phase / stale / duplicate fail safe | no `PHASE_NOT_ALLOWED` for `*`; stale & duplicate before ledger | source-verified | pass |
| Cancel exists | none | source-verified | n/a (not offered) |

## Trace record

- Public tool: `get_advice`; consumers reject stale/unknown refs.
- Handler: `infoAdviceToolEntries`.
- Engine mutation: none on rejection.
- Night caller: `finance-system.ts#advanceAdviceNight` (auto-delivery, no
  cancel hook).
- Ledger/NAV: untouched on every rejection path.
- Evidence: `source-verified`; no runtime probe.

## Status

Rejection/guard paths are clean. The pending-cap eviction is the only path
that can take the fee and deliver nothing (F3).

