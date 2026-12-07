import type { SessionEvent, SessionView } from '../api/types.ts';

export interface SessionState {
  readonly status: 'idle' | 'live' | 'closed' | 'failed';
  readonly session?: SessionView;
  readonly pendingTurnId?: string;
  readonly events: readonly SessionEvent[];
  readonly error?: string;
}

export const initialSessionState: SessionState = {
  status: 'idle',
  events: [],
};

const MAX_EVENTS = 200;

function appendEvent(
  state: SessionState,
  event: SessionEvent,
): readonly SessionEvent[] {
  const events = [...state.events, event];
  return events.length > MAX_EVENTS ? events.slice(-MAX_EVENTS) : events;
}

export function sessionReducer(
  state: SessionState,
  event: SessionEvent,
): SessionState {
  switch (event.kind) {
    case 'session_started':
      return { ...state, status: 'live', events: appendEvent(state, event) };
    case 'turn_requested':
      return {
        ...state,
        status: 'live',
        pendingTurnId: event.turnId,
        events: appendEvent(state, event),
      };
    case 'turn_resolved':
      return {
        ...state,
        pendingTurnId:
          state.pendingTurnId === event.turnId
            ? undefined
            : state.pendingTurnId,
        events: appendEvent(state, event),
      };
    case 'state_changed':
      return {
        ...state,
        session: event.session,
        events: appendEvent(state, event),
      };
    case 'phase_advanced':
    case 'day_advanced':
      return { ...state, events: appendEvent(state, event) };
    case 'session_completed':
      return {
        ...state,
        status: 'closed',
        pendingTurnId: undefined,
        events: appendEvent(state, event),
      };
    case 'session_failed':
      return {
        ...state,
        status: 'failed',
        error: event.message,
        events: appendEvent(state, event),
      };
    case 'stream_closed':
      return { ...state, status: 'closed', events: appendEvent(state, event) };
    default:
      return state;
  }
}

export function reduceSessionEvents(
  state: SessionState,
  events: readonly SessionEvent[],
): SessionState {
  return events.reduce(sessionReducer, state);
}
