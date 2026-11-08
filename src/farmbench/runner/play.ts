/** Exposes human play routes: briefings, calls, and phase advancement. */

import { createRun } from '../engine/facade.ts';
import { buildObservation } from '../engine/observe.ts';
import {
  availableTools,
  type BatchCall,
  createSession,
  invokeBatch,
  invokeTool,
  type ToolEnvelope,
  type ToolSession,
} from './dispatcher.ts';

export interface PlaySession {
  readonly session: ToolSession;
  readonly history: readonly string[];
}

/** Starts a human play session from a seed. */
export async function startPlayDay(seed: string): Promise<PlaySession> {
  const run = await createRun({ seed });
  return { session: createSession(run), history: [`started day 1 (${seed})`] };
}

/** Renders a human-readable briefing for the current phase. */
export function playBriefing(play: PlaySession): string {
  const { state } = play.session.run;
  const observation = buildObservation(state);
  const lines = [
    `Day ${observation.day}, ${observation.phase} — cash ${observation.finance.cashCents}c, debt ${observation.finance.debtCents}c.`,
    `Fields: ${observation.fields.length}, herds: ${observation.herds.length}, work orders: ${observation.workOrders.length}.`,
  ];
  if (observation.alerts.length > 0) {
    lines.push(
      `Alerts: ${observation.alerts.map((alert) => alert.message).join('; ')}.`,
    );
  } else {
    lines.push('Alerts: none.');
  }
  if (observation.deadlines.length > 0) {
    lines.push(
      `Deadlines: ${observation.deadlines
        .map((deadline) => `${deadline.id} in ${deadline.daysUntil}d`)
        .join('; ')}.`,
    );
  } else {
    lines.push('Deadlines: none.');
  }
  lines.push(`Tools: ${availableTools(play.session).join(', ')}.`);
  return lines.join('\n');
}

/** Submits human tool calls and records them in the play history. */
export async function submitPlayCalls(
  play: PlaySession,
  calls: readonly BatchCall[],
): Promise<{ play: PlaySession; results: readonly ToolEnvelope[] }> {
  const results = await invokeBatch(play.session, calls);
  const summary = calls
    .map((call, index) => {
      const result = results[index];
      return `${call.name}=${result === undefined ? 'missing' : result.code}`;
    })
    .join(', ');
  return {
    play: {
      session: play.session,
      history: [...play.history, `calls: ${summary}`],
    },
    results,
  };
}

/** Advances one phase and records the transition. */
export async function advancePlayPhase(
  play: PlaySession,
): Promise<PlaySession> {
  const result = await invokeTool(play.session, 'end_phase');
  return {
    session: play.session,
    history: [
      ...play.history,
      `advanced to ${play.session.run.state.clock.phase} (${result.code})`,
    ],
  };
}

/** Advances to the next morning and records the new day. */
export async function advancePlayDay(play: PlaySession): Promise<PlaySession> {
  const result = await invokeTool(play.session, 'end_day');
  return {
    session: play.session,
    history: [
      ...play.history,
      `advanced to day ${play.session.run.state.clock.day} (${result.code})`,
    ],
  };
}
