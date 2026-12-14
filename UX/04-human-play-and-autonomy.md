# Human play and autonomy

This document specifies how a person drives the same simulation as a model, how copilot approval works, how autonomy switches are constrained, and how human evidence is kept separate.

## 1. Design principle

Human play is not a second game. It is the same `ToolSession`, the same dispatcher, the same phase clock, the same round budget, and the same scoring. The only difference is who chooses the calls for each turn.

The implementation reuses:

- `executeAttempt` (`src/farmbench/season/attempt.ts:367`) for managed run creation, scoring, provenance, result cards, manifests, and archives;
- `runProviderDay` (`src/farmbench/providers/session.ts:359`) for phase loops, round budgets, reflection, and prompt assembly;
- `ProviderAdapter` (`src/farmbench/providers/types.ts:272`) as the turn boundary;
- `invokeBatch` (`src/farmbench/runner/dispatcher.ts:1655`) for dispatch and round charging;
- `startPlayDay` and the play helpers (`src/farmbench/runner/play.ts:106`) for briefing and parity concepts.

## 2. Why a provider adapter

A `HumanProvider` implements the same interface as an AI adapter. That gives human mode, copilot, and takeover one integration point and avoids duplicating the phase loop.

```ts
interface HumanProviderOptions {
  readonly sessionId: string;
  readonly queue: TurnQueue;
  readonly mode: () => AutonomyMode;
  readonly aiAdapter?: ProviderAdapter;
  readonly onTurnContext?: (context: TurnContext) => void;
  readonly approve?: (proposal: Proposal) => Promise<ApprovedCalls>;
}

class HumanProvider implements ProviderAdapter {
  readonly name = 'human';
  invoke(request: ProviderRequest): Promise<ProviderResponse>;
}
```

The provider ignores the LLM prompt for display purposes but may store its fingerprint for parity evidence. It uses `request.tools` only as a cross-check; the authoritative tool list comes from the live session.

The returned `ProviderResponse` is constructed as:

```ts
{
  text: submittedText ?? `human: ${calls.map((call) => call.name).join(', ')}`,
  model: 'human',
  tokensUsed: 0,
  usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
  latencyMs: Math.max(0, Date.now() - turnStartedAt),
  finishReason: calls.length === 0 ? 'stop' : 'tool_calls',
  toolCalls: calls,
}
```

Human sessions must not set `timeoutMs`. `runProviderDay` wraps `adapter.invoke` in a provider timeout when `timeoutMs` is defined, and a human may legitimately take minutes to decide. The session abort signal is still honored on shutdown or stop. An empty batch is rejected by the turn queue; "do nothing" is expressed by advancing the phase, not by submitting nothing.

## 3. Access to the live session

The adapter needs the current `ToolSession` to build a `TurnContext`. `ProviderDayOptions` does not expose it today. Add one optional hook:

```ts
interface ProviderDayOptions {
  // existing fields...
  readonly onTurn?: (context: {
    readonly session: ToolSession;
    readonly round: number;
    readonly phase: Phase;
    readonly tools: readonly ProviderTool[];
  }) => void;
}
```

`runProviderDay` calls `options.onTurn?.(...)` immediately before `adapter.invoke`. The human provider registers this hook through its own options, stores the latest context, and uses it when building `turn_requested`.

This is a small, additive change in `providers/session.ts`. It does not alter AI behavior when the hook is absent. Golden tests must remain unchanged.

## 4. Turn lifecycle

Each turn is a small state machine:

```text
idle
  -> requested          (provider invoke; turn_requested emitted)
  -> editing            (human opens the turn)
  -> validating         (POST /turn received)
  -> dispatching        (provider resolves; runProviderDay invokes the batch)
  -> resolved           (turn_resolved emitted)
  -> idle
```

Failure and alternative paths:

- `requested -> canceled`: session stopped or aborted; the provider resolves with an interrupted response.
- `requested -> proposed`: copilot AI returned a proposal; `proposal_ready` emitted.
- `proposed -> editing`: human edits.
- `proposed -> approved`: human approves unchanged.
- `proposed -> rejected`: human rejects; the provider loops back to a new AI proposal or to manual editing without charging a round.
- `validating -> requested`: invalid calls; the turn stays pending and the client may resubmit.
- `dispatching -> resolved`: batch success or failure; the dispatcher's envelope is returned.

`TurnQueue` enforces one pending turn per session:

```ts
interface PendingTurn {
  readonly turnId: string;
  readonly createdAt: string;
  readonly request: ProviderRequest;
  readonly context: TurnContext;
  resolve(response: ProviderResponse): void;
  reject(error: Error): void;
}

interface TurnQueue {
  open(turn: PendingTurn): void;
  submit(turnId: string, calls: readonly BatchCall[], text?: string): TurnSubmissionResult;
  cancel(turnId: string, reason: string): void;
  pending(): PendingTurn | undefined;
}
```

Submitting a stale turn id returns `TURN_CONFLICT`. A second submit for the same turn while dispatch is in flight also returns `TURN_CONFLICT`.

## 5. What the human sees

`TurnContext` is built from the live session, not from the prompt:

- `session`: day, year, phase, rounds left, cash, debt, NAV, autonomy label.
- `observation`: the engine's `buildObservation(state)` projected to stable UI fields.
- `alerts` and `deadlines`: actionable and factual.
- `fields`, `herds`, `workOrders`, `inventory`, `finance`, `map`: entity views for contextual actions.
- `tools`: available tools with domain, action, phase, availability, prerequisite, read-only, dry-run support, and input schema.
- `roundBudget`: used, left, max for the current phase.

The UI must not show hidden state. If observability is not `full`, the same `applyAgentObservability` used for the agent prompt is applied before projection. A "parity" badge explains when information is limited.

## 6. Autonomy modes

### 6.1 Manual

- The human writes or stages every call.
- No AI call is made during the run.
- Evidence label: `human`.
- Eligible for the human board.

### 6.2 Advisor

- Manual dispatch, plus an optional advisor request.
- The advisor is a separate AI call built from the current observation and a short question.
- The response is displayed as text and is never executed.
- Advisor calls are not part of the run transcript and do not affect rounds.
- Evidence label: `human-advisor`.
- Eligible for the human board with an advisor flag.

### 6.3 Copilot

- The AI adapter is called with the same `ProviderRequest` the autopilot loop would use.
- The proposal is displayed with per-call arguments and a short rationale.
- The human may approve, edit, remove, or reject.
- Only the final approved batch is dispatched.
- A rejection does not charge a round; the provider waits for a new proposal or manual calls.
- Evidence label: `ai-assisted`.
- Not eligible for the AI board. Goes to the human board with an `aiAssisted` flag, or is unranked if the operator chooses.

### 6.4 Autopilot

- Existing AI behavior. No human in the loop.
- Evidence label: `ai`.
- Eligible for the AI board.

### 6.5 Hybrid

- A run that used more than one autonomy source across turns.
- Evidence label: `hybrid`.
- Excluded from both boards by default. The UI shows a "Hybrid, unranked" badge.
- Allowed only in practice mode, or explicitly acknowledged at creation with a scored=false warning.

## 7. Mode switching rules

- Scored run: autonomy is fixed at creation. `POST /mode` returns `409 CONFLICT`.
- Practice run: switching is allowed between turns. A pending turn keeps its original mode; the new mode applies to the next turn.
- If the user switches while a human turn is pending, the UI offers:
  - "Submit current calls" (resolve the turn);
  - "Hand back" (cancel the turn and switch);
  - "Cancel" (stay).
- A switch to or from copilot updates the session's autonomy label. Once a run has used more than one source, the label becomes `hybrid` and cannot return to a pure label.

## 8. Round budget

The dispatcher charges one round per batch (up to twelve calls), not per call. The human UI should exploit this:

- A screen's staged actions are submitted together.
- Read-only calls can be batched with mutations when the mutation is last in the batch and valid.
- `end_phase` and `end_day` must be last in a batch.
- A failed batch rolls back the batch's writes and charges a round, matching the dispatcher's behavior.

Exact parity mode uses the phase table (`morning` 10, `afternoon` 10, `evening` 10, `night` 0, reflection 10). Practice mode may pass `maxRoundsPerPhase` to relax this. The session view always shows which budget is active.

## 9. Phase and day advancement

- `advance to phase`: calls `end_phase`.
- `advance to day`: calls `advance_one_day`.
- `advance to reflection`: uses the existing `advancePlayReflection` logic (`end_phase` with `reflect: true` until the reflection window opens, then `end_day`).
- Advancing is a normal tool call and consumes a round when applicable.
- The UI shows a pre-advance summary: payroll, obligations, weather forecast, and any known settlements for the phase being closed.

## 10. Reflection and memory

The provider loop already handles the reflection phase. In human mode:

- Reflection tools are available as in the agent session.
- Memory entries are displayed in a dedicated panel with pagination.
- The human may update memory through the same tools.
- Reflection rounds count against the reflection budget.

No special-casing is required beyond rendering the memory tools well.

## 11. Persistence and resume

### 11.1 During a session

- The run is a managed run created with `createManagedRun` (`src/farmbench/persistence/run-manager.ts:67`).
- Snapshot mode is `phase` for human sessions (not `nightly`), so the latest committed phase is always resumable.
- Provider turns are recorded through `recordProviderTurn` or `recordProviderTurns` on the run store, which gives replay and narrative the human history.
- The turn queue is not persisted. A pending turn is lost on restart; the session resumes at the next phase boundary.

### 11.2 Resume

On server start:

1. Enumerate managed runs with provider `human` and status `running`.
2. Open the store read-only and find the latest snapshot.
3. Restore the state and grid records.
4. Create a session with `createSession`.
5. Restore the round budget for the current phase from the snapshot's phase.
6. Mark the session `paused` until the operator resumes.

Resume requires `runProviderDay` to start from the session's current phase rather than always `morning`. The current loop iterates `DAY_PHASES` and breaks on a mismatch. Change it to iterate from the current phase while preserving fresh-session behavior:

```ts
function remainingPhases(phase: Phase): readonly Phase[] {
  const index = DAY_PHASES.indexOf(phase);
  return index < 0 ? DAY_PHASES : DAY_PHASES.slice(index);
}
```

Reflection is a dispatcher-level window, not a `DAY_PHASES` entry. If a snapshot is ever committed at reflection, resume at the next morning rather than guessing. Keep the existing day-change break. Add a test that a session restored at afternoon completes the remaining phases and produces the same terminal state as an uninterrupted run on the same inputs.

### 11.3 Server restart

- Committed phases survive.
- A pending turn is lost; the UI says so explicitly.
- In-flight tool calls are atomic at the dispatcher level; the last committed phase is consistent.
- The run stays `running` until the operator resumes or stops it. A stop scores at the stop point.

## 12. Scoring and evidence

Human runs reuse `executeAttempt` finalization:

- `scoreFarmRun(openingState, terminalState, outcome)`.
- `finishManagedRun` or `failManagedRun` writes the result card.
- `writeRunManifest` and `writeRunArchiveManifest` seal the artifacts.
- Provenance records `provider: 'human'`, `modelKey` as the participant slug, and `modelSettings.toolMode: 'session'`.

The result card is written under `results/human/<participant>/<runId>.json`. The season id is `human-<cohort>` or `human-play` by default.

The AI leaderboard builder must filter to `provider !== 'human'` and to records without a `hybrid` or `ai-assisted` flag. The human board builder does the inverse. Both filters are server-side; the UI cannot opt a human record into the AI board.

## 13. Practice mode

Practice mode is for learning and exploration:

- `practice: true` in the create request.
- Relaxed round budget is allowed.
- Snapshot branching is allowed: restore an earlier phase into a new run id.
- The result card is marked `excludedFromRanking: true` with a `practice` reason.
- The UI shows a persistent "Practice, unranked" badge.
- Practice runs never appear on either leaderboard.

Branching procedure:

1. Read the target snapshot and grid.
2. Create a new managed run with a new run id and `practice` provenance.
3. Restore the state and grid into a new session.
4. Continue from that phase.
5. Preserve the original run unchanged.

## 14. Advisor

The advisor is intentionally outside the run loop:

- Request: current observation projection plus an optional question.
- Response: short text, optional bullet list of tradeoffs.
- The advisor may use the same provider configuration as the run.
- The advisor must not return executable calls in manual mode. If it suggests a tool, it is plain text.
- Advisor usage is recorded in the session view but not in the run transcript or score.
- The UI labels every advisor response: "Advisor opinion. Not executed."

## 15. Comparison view

The compare screen aligns two runs by day:

- same seed (the server verifies the seed commitment without exposing the seed in public views);
- same horizon;
- one AI run and one human run, or two human runs.

It shows NAV, cash, debt, work orders, and key events. It does not compute a combined score or rank. Each column carries its autonomy label.

## 16. Parity checks

Human mode should preserve the agent's contract. Tests should assert:

- The tool set visible to a human in a phase equals `availableTools(session)`.
- The round budget equals the AI budget in scored mode.
- A human run with a scripted list of calls produces the same state hash as an AI run that makes the same calls on the same seed.
- A human run and an AI run with identical calls produce identical scores.

These are the strongest guarantees that human mode is the same benchmark, not a different one.

## 17. Failure handling

- Browser disconnect: the pending turn stays open until reconnect or explicit cancel. The session does not advance on its own.
- Server shutdown: abort the session, commit the last phase, leave the run `running` or mark it `interrupted` if the operator requested stop.
- Provider failure in copilot: fall back to manual editing for that turn; do not lose the turn.
- Invalid calls: return per-call errors and keep the turn pending.
- Dispatcher rollback: surface the failed call and the unchanged state.
- Run lock conflict: refuse to create a second session for the same run identity.

## 18. What "no hand-holding" means in practice

- No automatic action suggestions in manual mode.
- No highlighted "best" action.
- No hidden subsidies or simplified rules.
- Prerequisites are explained, not bypassed.
- Disabled actions say why they are disabled.
- Costs and consequences are shown before commitment.
- The advisor is a visible, optional switch.

The interface should be approachable because it is organized and legible, not because it makes decisions for the player.
