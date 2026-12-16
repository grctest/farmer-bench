/** Renders the canonical provider conversation into adapter wire shapes. */
import type { ProviderMessage, ProviderRequest } from './types.ts';

// @lat: [[providers#Providers#Adapters]]
/** Messages to send: the conversation when present, else the single prompt. */
export function requestMessages(
  request: Pick<ProviderRequest, 'prompt' | 'messages'>,
): readonly ProviderMessage[] {
  return request.messages ?? [{ role: 'user', content: request.prompt }];
}

/** Serializes tool-call arguments as the wire format requires a string. */
function argumentsText(args: unknown): string {
  try {
    return JSON.stringify(args ?? {});
  } catch {
    return '{}';
  }
}

/**
 * Renders messages for OpenAI-compatible chat completions
 * (OpenRouter and the opencode inference endpoint).
 *
 * A tool result without a matching call id cannot be sent in the tool role,
 * so it degrades to a user message instead of producing an invalid request.
 */
export function toOpenAiMessages(
  messages: readonly ProviderMessage[],
): readonly Record<string, unknown>[] {
  return messages.map((message) => {
    if (message.role === 'tool') {
      if (message.toolCallId === undefined) {
        return { role: 'user', content: message.content };
      }
      return {
        role: 'tool',
        content: message.content,
        tool_call_id: message.toolCallId,
      };
    }
    if (message.role === 'assistant') {
      return {
        role: 'assistant',
        content: message.content,
        ...(message.toolCalls === undefined || message.toolCalls.length === 0
          ? {}
          : {
              tool_calls: message.toolCalls.map((call) => ({
                id: call.id,
                type: 'function',
                function: {
                  name: call.name,
                  arguments: argumentsText(call.args),
                },
              })),
            }),
      };
    }
    return { role: message.role, content: message.content };
  });
}

/**
 * Renders messages for the Ollama chat endpoint.
 *
 * Ollama carries no tool-call ids: assistant calls are replayed as tool calls
 * and results are matched by `tool_name`.
 */
export function toOllamaMessages(
  messages: readonly ProviderMessage[],
): readonly Record<string, unknown>[] {
  return messages.map((message) => {
    if (message.role === 'tool') {
      return {
        role: 'tool',
        content: message.content,
        ...(message.toolName === undefined
          ? {}
          : { tool_name: message.toolName }),
      };
    }
    if (message.role === 'assistant') {
      return {
        role: 'assistant',
        content: message.content,
        ...(message.toolCalls === undefined || message.toolCalls.length === 0
          ? {}
          : {
              tool_calls: message.toolCalls.map((call) => ({
                function: {
                  name: call.name,
                  arguments: call.args ?? {},
                },
              })),
            }),
      };
    }
    return { role: message.role, content: message.content };
  });
}
