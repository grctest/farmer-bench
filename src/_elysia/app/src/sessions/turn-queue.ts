import { randomUUID } from 'node:crypto';
import { ApiError } from '../errors.ts';
import type { BatchCall } from '../protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Human provider and turn queue]]
export interface TurnResolution {
  readonly calls: readonly BatchCall[];
  readonly text?: string;
}

export interface PendingTurn {
  readonly turnId: string;
  readonly createdAt: string;
  readonly promise: Promise<TurnResolution>;
  settled: boolean;
}

export interface OpenedTurn {
  readonly turnId: string;
  readonly createdAt: string;
  readonly promise: Promise<TurnResolution>;
}

export interface TurnSubmissionInput {
  readonly calls: readonly BatchCall[];
  readonly text?: string;
}

export class TurnQueue {
  private pendingTurn: PendingTurn | undefined;
  private resolveTurn: ((value: TurnResolution) => void) | undefined;
  private rejectTurn: ((error: Error) => void) | undefined;

  open(): OpenedTurn {
    if (this.pendingTurn !== undefined) {
      throw new ApiError('TURN_CONFLICT', 'A turn is already pending');
    }
    const turnId = randomUUID();
    const createdAt = new Date().toISOString();
    const promise = new Promise<TurnResolution>((resolve, reject) => {
      this.resolveTurn = resolve;
      this.rejectTurn = reject;
    });
    this.pendingTurn = { turnId, createdAt, promise, settled: false };
    return { turnId, createdAt, promise };
  }

  submit(turnId: string, input: TurnSubmissionInput): TurnResolution {
    const pending = this.pendingTurn;
    if (pending === undefined || pending.turnId !== turnId || pending.settled) {
      throw new ApiError(
        'TURN_CONFLICT',
        'Turn is stale, already resolved, or not pending',
      );
    }
    pending.settled = true;
    this.pendingTurn = undefined;
    const resolution: TurnResolution = {
      calls: input.calls,
      ...(input.text === undefined ? {} : { text: input.text }),
    };
    this.resolveTurn?.(resolution);
    this.resolveTurn = undefined;
    this.rejectTurn = undefined;
    return resolution;
  }

  cancel(reason = 'Turn canceled'): void {
    const pending = this.pendingTurn;
    this.pendingTurn = undefined;
    if (pending === undefined) return;
    pending.settled = true;
    this.rejectTurn?.(new Error(reason));
    this.resolveTurn = undefined;
    this.rejectTurn = undefined;
  }

  pending():
    | { readonly turnId: string; readonly createdAt: string }
    | undefined {
    const pending = this.pendingTurn;
    return pending === undefined
      ? undefined
      : { turnId: pending.turnId, createdAt: pending.createdAt };
  }
}
