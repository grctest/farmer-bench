/** Conversation accumulation, rendering and budget trimming for provider days. */

import type { UnknownRecord } from 'type-fest';
import { canonicalHash } from '../core/canonical.ts';
import type { ToolEnvelope } from '../runner/dispatcher.ts';
import { boundToolResultData } from '../runner/dispatcher-transcript.ts';
import { MAX_TOOL_RESULT_PREVIEW_CHARS } from '../runner/limits.ts';
import {
  type ProviderMessage,
  type ProviderToolCall,
  redactProviderText,
} from './types.ts';

// @lat: [[providers#Providers#Session loop]]
/**
 * Conversation state carried across the simulated days of one session span.
 * Trimming mutates the arrays in place, so a span shares one object.
 */
export interface ProviderConversation {
  readonly messages: ProviderMessage[];
  /** Index in `messages` where each round starts, in round order. */
  readonly roundStarts: number[];
  /** Old rounds folded or dropped so far across the whole span. */
  collapsedRounds: number;
  /** Absolute run day the conversation opened on. */
  readonly startAbsoluteDay: number;
}

/** Opens an empty conversation for a span starting at `startAbsoluteDay`. */
export function createProviderConversation(
  startAbsoluteDay: number,
): ProviderConversation {
  return {
    messages: [],
    roundStarts: [],
    collapsedRounds: 0,
    startAbsoluteDay,
  };
}

/**
 * Fixed span bucket for a day: buckets advance every `spanDays` from the span
 * start, so a multi-day sleep that crosses a boundary resumes in a new bucket.
 */
export function spanBucketFor(
  startAbsoluteDay: number,
  absoluteDay: number,
  spanDays: number,
): number {
  const span = Math.max(1, Math.floor(spanDays));
  return Math.floor((absoluteDay - startAbsoluteDay) / span);
}

/** Evidence label for the configured session span; 1 day stays `per-day`. */
export function conversationModeFor(
  spanDays: number,
): 'per-day' | `span:${number}` {
  const span = Math.max(1, Math.floor(spanDays));
  return span === 1 ? 'per-day' : `span:${span}`;
}

/** Bounded, redacted summary of one dispatched batch for the next prompt. */
export function summarizeBatchResults(
  calls: readonly { readonly name: string }[],
  results: readonly ToolEnvelope[],
): string {
  const lines: string[] = [];
  const total = Math.max(calls.length, results.length);
  for (let index = 0; index < total; index += 1) {
    const name = calls[index]?.name ?? 'tool';
    const result = results[index];
    if (result === undefined) {
      lines.push(`${name}: no result`);
      continue;
    }
    const data =
      typeof result.data === 'object' && result.data !== null
        ? (result.data as UnknownRecord)
        : {};
    const message =
      typeof data['message'] === 'string'
        ? data['message']
        : typeof data['reason'] === 'string'
          ? data['reason']
          : undefined;
    const enabling =
      typeof data['enablingTool'] === 'string'
        ? data['enablingTool']
        : undefined;
    lines.push(
      `${name}: ${result.code}${
        message === undefined
          ? ''
          : ` - ${redactProviderText(message).slice(0, 240)}`
      }${enabling === undefined ? '' : ` (next: ${enabling})`}`,
    );
  }
  return lines.join('\n').slice(0, 2_000);
}

/** Appends the assistant turn, assigning deterministic ids to native calls. */
export function appendAssistantTurn(
  conversation: ProviderMessage[],
  text: string,
  calls: readonly ProviderToolCall[],
  requestId: string,
): readonly ProviderToolCall[] {
  const identified = calls.map((call, index) => ({
    id: call.id ?? `call-${requestId}-${index}`,
    name: call.name,
    args: call.args,
  }));
  conversation.push({
    role: 'assistant',
    content: text,
    ...(identified.length === 0 ? {} : { toolCalls: identified }),
  });
  return identified;
}

/** Bounds one tool envelope for a conversation tool message. */
function toolResultContent(result: ToolEnvelope): string {
  let payload: string;
  try {
    payload = JSON.stringify({
      ok: result.ok,
      code: result.code,
      roundsLeft: result.roundsLeft,
      navCents: result.navCents,
      data: boundToolResultData(result.data),
      ...(result.advisory === undefined ? {} : { advisory: result.advisory }),
      ...(result.phaseClosed === undefined
        ? {}
        : {
            phaseClosed: result.phaseClosed.reason,
            nextPhase: result.phaseClosed.nextPhase,
          }),
    });
  } catch {
    payload = JSON.stringify({ ok: result.ok, code: result.code });
  }
  return payload.length > MAX_TOOL_RESULT_PREVIEW_CHARS
    ? `${payload.slice(0, MAX_TOOL_RESULT_PREVIEW_CHARS)}…[truncated]`
    : payload;
}

/** Appends tool results as native tool turns or one text-protocol message. */
export function appendBatchResults(
  conversation: ProviderMessage[],
  calls: readonly { readonly name: string }[],
  results: readonly ToolEnvelope[],
  assistantCalls: readonly ProviderToolCall[],
  native: boolean,
): void {
  if (results.length === 0) return;
  if (native) {
    results.forEach((toolResult, index) => {
      const call = calls[index];
      if (call === undefined) return;
      const id = assistantCalls[index]?.id;
      conversation.push({
        role: 'tool',
        content: toolResultContent(toolResult),
        ...(id === undefined ? {} : { toolCallId: id }),
        toolName: call.name,
      });
    });
    return;
  }
  conversation.push({
    role: 'user',
    content: `Tool results:\n${results
      .map(
        (toolResult, index) =>
          `${calls[index]?.name ?? 'tool'}: ${toolResultContent(toolResult)}`,
      )
      .join('\n')}`,
  });
}

/** Ceiling for one collapsed tool result inside the conversation. */
const COLLAPSED_TOOL_RESULT_CHARS = 240;

/** Estimated request characters of one conversation message. */
function messageChars(message: ProviderMessage): number {
  return (
    message.content.length +
    (message.toolCalls === undefined
      ? 0
      : JSON.stringify(message.toolCalls).length)
  );
}

/** Estimated request characters of the whole conversation. */
function conversationChars(messages: readonly ProviderMessage[]): number {
  return messages.reduce((total, message) => total + messageChars(message), 0);
}

/** Reads the result code from a rendered tool result without trusting it. */
function toolResultCode(content: string): string {
  try {
    const parsed: unknown = JSON.parse(content);
    if (parsed !== null && typeof parsed === 'object') {
      const code = (parsed as UnknownRecord)['code'];
      if (typeof code === 'string') return code;
    }
  } catch {
    // Not JSON: fall through to a short prefix.
  }
  return content.slice(0, 40);
}

/** One-line deterministic summary of a round being folded away. */
function summarizeRound(messages: readonly ProviderMessage[]): string {
  const parts: string[] = [];
  for (const message of messages) {
    if (message.role === 'assistant') {
      const text = message.content.trim();
      if (text !== '') parts.push(text.slice(0, 120));
      for (const call of message.toolCalls ?? []) {
        parts.push(`called ${call.name}`);
      }
    } else if (message.role === 'tool') {
      parts.push(
        `${message.toolName ?? 'tool'}: ${toolResultCode(message.content)}`,
      );
    }
  }
  return parts.join('; ').slice(0, 400);
}

/**
 * Fits the day conversation into the prompt budget: older tool results shrink
 * first, then old rounds fold into one summary each, then those fold away,
 * leaving only the newest round. Round boundaries stay aligned so assistant
 * tool calls are never separated from their results. Returns rounds collapsed.
 */
export function trimConversation(
  messages: ProviderMessage[],
  roundStarts: number[],
  budget: number,
): number {
  if (conversationChars(messages) <= budget) return 0;
  let collapsed = 0;
  const newestStart = roundStarts[roundStarts.length - 1] ?? 0;
  for (let index = 0; index < newestStart; index += 1) {
    const message = messages[index];
    if (message === undefined || message.role !== 'tool') continue;
    if (message.content.length <= COLLAPSED_TOOL_RESULT_CHARS) continue;
    messages[index] = {
      ...message,
      content: `${message.content.slice(0, COLLAPSED_TOOL_RESULT_CHARS)}…[collapsed]`,
    };
    if (conversationChars(messages) <= budget) return collapsed;
  }
  if (roundStarts.length > 2) {
    const folded: ProviderMessage[] = [];
    for (let round = 1; round < roundStarts.length - 1; round += 1) {
      const start = roundStarts[round] ?? 0;
      const end = roundStarts[round + 1] ?? messages.length;
      folded.push({
        role: 'user',
        content: `[round collapsed: ${summarizeRound(messages.slice(start, end))}]`,
      });
      collapsed += 1;
    }
    const openerEnd = roundStarts[1] ?? 0;
    messages.splice(
      0,
      messages.length,
      ...messages.slice(0, openerEnd),
      ...folded,
      ...messages.slice(newestStart),
    );
    roundStarts.splice(
      0,
      roundStarts.length,
      0,
      ...folded.map((_, index) => index + 1),
      folded.length + 1,
    );
    if (conversationChars(messages) <= budget) return collapsed;
  }
  const openerEnd = roundStarts[1] ?? 0;
  const lastStart = roundStarts[roundStarts.length - 1] ?? 0;
  if (lastStart > openerEnd) {
    collapsed += roundStarts.length - 2;
    messages.splice(
      0,
      messages.length,
      ...messages.slice(0, openerEnd),
      ...messages.slice(lastStart),
    );
    roundStarts.splice(0, roundStarts.length, 0, openerEnd);
    if (conversationChars(messages) <= budget) return collapsed;
  }
  if (roundStarts.length > 1) {
    const start = roundStarts[roundStarts.length - 1] ?? 0;
    collapsed += roundStarts.length - 1;
    messages.splice(0, messages.length, ...messages.slice(start));
    roundStarts.splice(0, roundStarts.length, 0);
  }
  return collapsed;
}

/** Conversation size evidence recorded on one provider turn. */
export function conversationEvidence(
  messages: readonly ProviderMessage[],
  collapsedRounds: number,
): {
  readonly conversationMessages: number;
  readonly conversationChars: number;
  readonly conversationCollapsedRounds?: number;
  readonly conversationHash: string;
} {
  return {
    conversationMessages: messages.length,
    conversationChars: conversationChars(messages),
    conversationHash: canonicalHash(messages),
    ...(collapsedRounds === 0
      ? {}
      : { conversationCollapsedRounds: collapsedRounds }),
  };
}
