/** Conversation accumulation, rendering and budget trimming for provider days. */

import type { ToolEnvelope } from '../runner/dispatcher.ts';
import { boundToolResultData } from '../runner/dispatcher-transcript.ts';
import { MAX_TOOL_RESULT_PREVIEW_CHARS } from '../runner/limits.ts';
import type { ProviderMessage, ProviderToolCall } from './types.ts';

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
      const code = (parsed as Record<string, unknown>)['code'];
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
 * Fits the day conversation into the prompt budget.
 *
 * Older tool results shrink first, then whole old rounds fold into one summary
 * message each, then those fold away, and finally only the newest round (a
 * self-contained prompt) remains. Round boundaries stay aligned so assistant
 * tool calls are never separated from their results. Returns the number of
 * rounds collapsed or dropped.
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
} {
  return {
    conversationMessages: messages.length,
    conversationChars: conversationChars(messages),
    ...(collapsedRounds === 0
      ? {}
      : { conversationCollapsedRounds: collapsedRounds }),
  };
}
