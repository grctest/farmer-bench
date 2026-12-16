import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
  ProviderTool,
  ToolSession,
} from '../benchmark.ts';
import type { Phase, SessionView, TurnContext } from '../protocol.ts';
import { buildTurnContext } from './observation.ts';
import type { TurnQueue } from './turn-queue.ts';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Human provider and turn queue]]
export interface TurnSeam {
  readonly session: ToolSession;
  readonly round: number;
  readonly phase: Phase;
  readonly tools: readonly ProviderTool[];
}

export interface HumanProviderOptions {
  readonly queue: TurnQueue;
  readonly sessionView: () => SessionView;
  readonly maxRoundsPerPhase?: number;
  readonly onTurnRequested: (context: TurnContext) => void;
}

export class HumanProvider implements ProviderAdapter {
  readonly name = 'human';

  private seam: TurnSeam | undefined;

  constructor(private readonly options: HumanProviderOptions) {}

  setTurnContext(seam: TurnSeam): void {
    this.seam = seam;
  }

  async invoke(_request: ProviderRequest): Promise<ProviderResponse> {
    const seam = this.seam;
    if (seam === undefined) {
      throw new Error('human provider invoked without a turn context');
    }
    const startedAt = performance.now();
    const pending = this.options.queue.open();
    try {
      const context = buildTurnContext({
        session: seam.session,
        sessionView: this.options.sessionView(),
        turnId: pending.turnId,
        round: seam.round,
        phase: seam.phase,
        ...(this.options.maxRoundsPerPhase === undefined
          ? {}
          : { maxRoundsPerPhase: this.options.maxRoundsPerPhase }),
      });
      this.options.onTurnRequested(context);
    } catch (error) {
      pending.promise.catch(() => undefined);
      this.options.queue.cancel('Failed to build turn context');
      throw error;
    }
    const resolution = await pending.promise;
    return {
      text:
        resolution.text ??
        (resolution.calls.length === 0
          ? 'human: no calls'
          : `human: ${resolution.calls.map((call) => call.name).join(', ')}`),
      model: 'human',
      tokensUsed: 0,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: Math.max(0, Math.round(performance.now() - startedAt)),
      finishReason: resolution.calls.length === 0 ? 'stop' : 'tool_calls',
      toolCalls: resolution.calls.map((call) => ({
        name: call.name,
        args: call.args,
      })),
    };
  }
}
