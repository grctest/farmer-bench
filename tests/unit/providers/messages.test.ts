/** Provider message rendering across adapter wire shapes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  requestMessages,
  toOllamaMessages,
  toOpenAiMessages,
} from '../../../src/farmbench/providers/messages.ts';
import type { ProviderMessage } from '../../../src/farmbench/providers/types.ts';

const CONVERSATION: readonly ProviderMessage[] = [
  { role: 'system', content: 'stay canonical' },
  { role: 'user', content: 'day one' },
  {
    role: 'assistant',
    content: '',
    toolCalls: [
      { id: 'call-1', name: 'get_observation', args: { phase: 'morning' } },
    ],
  },
  {
    role: 'tool',
    content: '{"ok":true}',
    toolCallId: 'call-1',
    toolName: 'get_observation',
  },
];

// @lat: [[unit-providers#Provider unit tests#provider message rendering]]
describe('provider message rendering', () => {
  test('prefers the conversation and falls back to the prompt', () => {
    expect(requestMessages({ prompt: 'hello' })).toEqual([
      { role: 'user', content: 'hello' },
    ]);
    expect(requestMessages({ prompt: 'hello', messages: CONVERSATION })).toBe(
      CONVERSATION,
    );
  });

  test('renders OpenAI-compatible roles, tool calls and tool results', () => {
    expect(toOpenAiMessages(CONVERSATION)).toEqual([
      { role: 'system', content: 'stay canonical' },
      { role: 'user', content: 'day one' },
      {
        role: 'assistant',
        content: '',
        tool_calls: [
          {
            id: 'call-1',
            type: 'function',
            function: {
              name: 'get_observation',
              arguments: '{"phase":"morning"}',
            },
          },
        ],
      },
      { role: 'tool', content: '{"ok":true}', tool_call_id: 'call-1' },
    ]);
    // A tool result without an id cannot use the tool role.
    expect(toOpenAiMessages([{ role: 'tool', content: 'orphan' }])).toEqual([
      { role: 'user', content: 'orphan' },
    ]);
  });

  test('renders Ollama roles with object arguments and tool names', () => {
    expect(toOllamaMessages(CONVERSATION)).toEqual([
      { role: 'system', content: 'stay canonical' },
      { role: 'user', content: 'day one' },
      {
        role: 'assistant',
        content: '',
        tool_calls: [
          {
            function: {
              name: 'get_observation',
              arguments: { phase: 'morning' },
            },
          },
        ],
      },
      { role: 'tool', content: '{"ok":true}', tool_name: 'get_observation' },
    ]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(toOpenAiMessages).not.toBeAny();
expectTypeOf(toOllamaMessages).not.toBeAny();
expectTypeOf(requestMessages).not.toBeAny();
