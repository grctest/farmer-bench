/** Conversation accumulation, rendering and budget trimming for provider days. */

import type { UnknownRecord } from 'type-fest';
import { canonicalHash } from '../core/canonical.ts';
import type { ToolEnvelope } from '../runner/dispatcher.ts';
import {
  boundConversationEnvelope,
  boundToolResultData,
} from '../runner/dispatcher-transcript.ts';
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

/** Envelope metadata carried ahead of the bounded tool result payload. */
function toolEnvelopeMeta(result: ToolEnvelope): Record<string, unknown> {
  return {
    ok: result.ok,
    code: result.code,
    roundsLeft: result.roundsLeft,
    navCents: result.navCents,
    // Canonical state identity reaches the agent here: the envelope carries
    // the domain-prefixed hash, so the model can capture and compare frames.
    stateHash: result.stateHash,
    ...(result.stateHashBefore === undefined
      ? {}
      : { stateHashBefore: result.stateHashBefore }),
    ...(result.advisory === undefined ? {} : { advisory: result.advisory }),
    ...(result.phaseClosed === undefined
      ? {}
      : {
          phaseClosed: result.phaseClosed.reason,
          nextPhase: result.phaseClosed.nextPhase,
        }),
  };
}

/** Bounds one tool envelope for a conversation tool message. */
function toolResultContent(result: ToolEnvelope): string {
  const meta = toolEnvelopeMeta(result);
  const data = boundToolResultData(result.data);
  let payload: string;
  try {
    payload = JSON.stringify({ ...meta, data });
  } catch {
    return JSON.stringify({ ok: result.ok, code: result.code });
  }
  if (payload.length <= MAX_TOOL_RESULT_PREVIEW_CHARS) return payload;
  // A payload over the conversation budget keeps its digest, the critical
  // alert/deadline slice and the loss flag instead of a mid-JSON slice that
  // silently drops every field at the tail of the observation.
  return boundConversationEnvelope(
    meta,
    data,
    payload,
    MAX_TOOL_RESULT_PREVIEW_CHARS,
  );
}

/** Appends tool results as native tool turns or one text-protocol message. */
export function appendBatchResults(
  conversation: ProviderMessage[],
  calls: readonly { readonly name: string }[],
  results: readonly ToolEnvelope[],
  assistantCalls: readonly ProviderToolCall[],
  native: boolean,
): void {
  if (!native) {
    if (results.length === 0) return;
    conversation.push({
      role: 'user',
      content: `Tool results:\n${results
        .map(
          (toolResult, index) =>
            `${calls[index]?.name ?? 'tool'}: ${toolResultContent(toolResult)}`,
        )
        .join('\n')}`,
    });
    return;
  }
  if (assistantCalls.length === 0) return;
  // Every native tool call must be answered by exactly one tool turn. Record
  // the ids that actually get a result, then drop any dangling assistant call
  // (legacy/malformed batches whose result count is short of the call count).
  const answered = new Set<string>();
  for (let index = 0; index < results.length; index += 1) {
    const toolResult = results[index];
    const call = calls[index];
    const id = assistantCalls[index]?.id;
    if (toolResult === undefined || call === undefined || id === undefined) {
      continue;
    }
    answered.add(id);
    conversation.push({
      role: 'tool',
      content: toolResultContent(toolResult),
      toolCallId: id,
      toolName: call.name,
    });
  }
  // The assistant turn carrying these calls is the newest assistant message.
  // Prune tool calls with no matching result so no provider sees an
  // unanswered native tool_call.
  for (let index = conversation.length - 1; index >= 0; index -= 1) {
    const message = conversation[index];
    if (
      message === undefined ||
      message.role !== 'assistant' ||
      message.toolCalls === undefined
    ) {
      continue;
    }
    const kept = message.toolCalls.filter(
      (call) => call.id === undefined || answered.has(call.id),
    );
    if (kept.length !== message.toolCalls.length) {
      conversation[index] = {
        ...message,
        ...(kept.length === 0 ? {} : { toolCalls: kept }),
      };
    }
    return;
  }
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
  // A previously collapsed result embeds the code it was folded with; keep
  // re-reading it so repeated trims never lose the audit label.
  const collapsed = /\[collapsed code=([^\]]*)\]/.exec(content);
  if (collapsed !== null) return collapsed[1] ?? '';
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
  // Rounds already folded into summaries: a summary dropped later must not be
  // counted as collapsed a second time.
  let foldedCount = 0;
  const newestStart = roundStarts[roundStarts.length - 1] ?? 0;
  for (let index = 0; index < newestStart; index += 1) {
    const message = messages[index];
    if (message === undefined || message.role !== 'tool') continue;
    if (message.content.length <= COLLAPSED_TOOL_RESULT_CHARS) continue;
    const code = toolResultCode(message.content);
    const marker = `…[collapsed code=${code.slice(0, 80)}]`;
    const prefix = Math.max(0, COLLAPSED_TOOL_RESULT_CHARS - marker.length);
    messages[index] = {
      ...message,
      content: `${message.content.slice(0, prefix)}${marker}`,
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
      foldedCount += 1;
    }
    const openerEnd = roundStarts[1] ?? 0;
    messages.splice(
      0,
      messages.length,
      ...messages.slice(0, openerEnd),
      ...folded,
      ...messages.slice(newestStart),
    );
    // Folded summaries begin at the real opener end, not at index 1. Rebuild
    // every boundary from the post-splice positions so later trims slice on
    // correct boundaries and never split an assistant tool-call turn from its
    // tool messages.
    roundStarts.splice(
      0,
      roundStarts.length,
      0,
      ...folded.map((_, index) => openerEnd + index),
      openerEnd + folded.length,
    );
    if (conversationChars(messages) <= budget) return collapsed;
  }
  const openerEnd = roundStarts[1] ?? 0;
  const lastStart = roundStarts[roundStarts.length - 1] ?? 0;
  if (lastStart > openerEnd) {
    // Only middle rounds that were not already folded count as newly collapsed.
    collapsed += Math.max(0, roundStarts.length - 2 - foldedCount);
    foldedCount = 0;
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
    collapsed += Math.max(0, roundStarts.length - 1 - foldedCount);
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
