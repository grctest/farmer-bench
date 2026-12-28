/** Replay frame hash display: the published hash or an explicit unavailable state. */

export interface ReplayHashFrame {
  readonly stateHash?: string;
  readonly hashUnavailableReason?: string;
}

export function replayFrameHashLabel(frame: ReplayHashFrame): string {
  const hash = frame.stateHash;
  if (typeof hash === 'string' && hash.length > 0) return hash;
  const reason = frame.hashUnavailableReason;
  return reason === undefined || reason.length === 0
    ? 'State hash not published for this frame.'
    : `State hash unavailable: ${reason}.`;
}
