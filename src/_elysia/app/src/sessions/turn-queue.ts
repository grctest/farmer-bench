import { randomUUID } from 'node:crypto';
import { ApiError } from '../errors.ts';
import type { BatchCall } from '../protocol.ts';

export interface TurnResolution {
  readonly calls: readonly BatchCall[];
  readonly text?: string;
  readonly approved?: boolean;
}

export type SubmissionDecision = 'settle' | 'keep';

export interface PendingTurn {
  readonly turnId: string;
  readonly createdAt: string;
  readonly promise: Promise<TurnResolution>;
  readonly onSubmission?: (
    submission: TurnSubmissionInput,
  ) => SubmissionDecision;
  settled: boolean;
}

export interface TurnSubmissionInput {
  readonly calls: readonly BatchCall[];
  readonly text?: string;
  readonly approve?: boolean;
}

export interface OpenedTurn {
  readonly turnId: string;
  readonly createdAt: string;
  readonly promise: Promise<TurnResolution>;
}

export class TurnQueue {
  private pendingTurn: PendingTurn | undefined;
  private resolveTurn: ((value: TurnResolution) => void) | undefined;
  private rejectTurn: ((error: Error) => void) | undefined;

  open(
    onSubmission?: (submission: TurnSubmissionInput) => SubmissionDecision,
  ): OpenedTurn {
    if (this.pendingTurn !== undefined) {
      throw new ApiError('TURN_CONFLICT', 'A turn is already pending');
    }
    const turnId = randomUUID();
    const createdAt = new Date().toISOString();
    const promise = new Promise<TurnResolution>((resolve, reject) => {
      this.resolveTurn = resolve;
      this.rejectTurn = reject;
    });
    this.pendingTurn = {
      turnId,
      createdAt,
      promise,
      ...(onSubmission === undefined ? {} : { onSubmission }),
      settled: false,
    };
    return { turnId, createdAt, promise };
  }

  submit(
    turnId: string,
    input: TurnSubmissionInput,
  ): TurnResolution | undefined {
    const pending = this.pendingTurn;
    if (pending === undefined || pending.turnId !== turnId || pending.settled) {
      throw new ApiError(
        'TURN_CONFLICT',
        'Turn is stale, already resolved, or not pending',
      );
    }
    const decision = pending.onSubmission?.(input) ?? 'settle';
    if (decision === 'keep') return undefined;
    pending.settled = true;
    this.pendingTurn = undefined;
    const resolution: TurnResolution = {
      calls: input.calls,
      ...(input.text === undefined ? {} : { text: input.text }),
      ...(input.approve === undefined ? {} : { approved: input.approve }),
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
