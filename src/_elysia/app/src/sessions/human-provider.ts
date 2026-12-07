import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
  ProviderTool,
  ToolSession,
} from '../benchmark.ts';
import type {
  AutonomyMode,
  Phase,
  ProposalView,
  SessionView,
  TurnContext,
} from '../protocol.ts';
import { buildTurnContext } from './observation.ts';
import type {
  SubmissionDecision,
  TurnQueue,
  TurnSubmissionInput,
} from './turn-queue.ts';

export interface TurnSeam {
  readonly session: ToolSession;
  readonly round: number;
  readonly phase: Phase;
  readonly tools: readonly ProviderTool[];
}

export interface HumanProviderOptions {
  readonly sessionId: string;
  readonly queue: TurnQueue;
  readonly mode: () => AutonomyMode;
  readonly sessionView: () => SessionView;
  readonly maxRoundsPerPhase?: number;
  readonly aiAdapter?: ProviderAdapter;
  readonly aiModel?: string;
  readonly onTurnRequested: (context: TurnContext) => void;
  readonly onProposalReady?: (turnId: string, proposal: ProposalView) => void;
}

export class HumanProvider implements ProviderAdapter {
  readonly name = 'human';

  private seam: TurnSeam | undefined;
  private proposal: ProposalView | undefined;
  private currentContext: TurnContext | undefined;

  constructor(private readonly options: HumanProviderOptions) {}

  setTurnContext(seam: TurnSeam): void {
    this.seam = seam;
  }

  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    const seam = this.seam;
    if (seam === undefined) {
      throw new Error('human provider invoked without a turn context');
    }
    const startedAt = performance.now();
    this.proposal = await this.buildProposal(request);
    const pending = this.options.queue.open((submission) =>
      this.onSubmission(submission),
    );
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
        ...(this.proposal === undefined
          ? {}
          : { pendingProposal: this.proposal }),
      });
      this.currentContext = context;
      this.options.onTurnRequested(context);
      if (this.proposal !== undefined) {
        this.options.onProposalReady?.(pending.turnId, this.proposal);
      }
    } catch (error) {
      pending.promise.catch(() => undefined);
      this.options.queue.cancel('Failed to build turn context');
      throw error;
    }
    const resolution = await pending.promise;
    this.proposal = undefined;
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

  private async buildProposal(
    request: ProviderRequest,
  ): Promise<ProposalView | undefined> {
    if (
      this.options.mode() !== 'copilot' ||
      this.options.aiAdapter === undefined ||
      this.options.aiModel === undefined
    ) {
      return undefined;
    }
    try {
      const response = await this.options.aiAdapter.invoke({
        ...request,
        model: this.options.aiModel,
      });
      return {
        text: response.text.slice(0, 4_000),
        calls: response.toolCalls.map((call) => ({
          name: call.name,
          args:
            typeof call.args === 'object' && call.args !== null
              ? (call.args as Record<string, unknown>)
              : {},
        })),
        ...(response.finishReason.length === 0
          ? {}
          : { rationale: response.finishReason.slice(0, 200) }),
      };
    } catch {
      return undefined;
    }
  }

  private onSubmission(submission: TurnSubmissionInput): SubmissionDecision {
    if (
      this.proposal !== undefined &&
      submission.approve === false &&
      submission.calls.length === 0
    ) {
      this.proposal = undefined;
      if (this.currentContext !== undefined) {
        const { pendingProposal: _proposal, ...rest } = this.currentContext;
        const next: TurnContext = rest;
        this.currentContext = next;
        this.options.onTurnRequested(next);
      }
      return 'keep';
    }
    return 'settle';
  }
}
