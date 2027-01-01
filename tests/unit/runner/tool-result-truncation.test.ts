/** Tool-result truncation auditability: sizing, digest, critical survival and
 * loss accounting for a bounded read (prompt_results/agent-extra-readiness/
 * observability/tool-result-truncation-auditability-farmer). */
import { describe, expect, test } from 'bun:test';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  appendBatchResults,
  createProviderConversation,
} from '../../../src/farmbench/providers/conversation.ts';
import {
  buildDayPrompt,
  providerToolsForSession,
} from '../../../src/farmbench/providers/session.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  boundConversationEnvelope,
  boundToolResultData,
  estimateJsonBytes,
} from '../../../src/farmbench/runner/dispatcher-transcript.ts';
import {
  MAX_TOOL_RESULT_BYTES,
  MAX_TOOL_RESULT_PREVIEW_CHARS,
} from '../../../src/farmbench/runner/limits.ts';

const PAD = 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096);

interface BoundedEnvelope {
  truncated: boolean;
  bytes: number;
  limit: number;
  digest: string;
  critical?: Record<string, unknown>;
  preview: string;
}

function bounded(data: unknown): BoundedEnvelope {
  return boundToolResultData(data) as BoundedEnvelope;
}

// @lat: [[unit-runner#Runner unit tests#dispatcher-transcript]]
describe('estimateJsonBytes', () => {
  test('counts a shared reference per occurrence instead of flagging a cycle', () => {
    const shared = { id: 'shared', values: [1, 2, 3] };
    const dag = { left: shared, right: shared };
    const estimate = estimateJsonBytes(dag);
    expect(estimate).toBeLessThan(MAX_TOOL_RESULT_BYTES);
    expect(estimate).toBeGreaterThanOrEqual(
      Buffer.byteLength(JSON.stringify(dag), 'utf8'),
    );
  });

  test('still flags a true cycle as over the limit', () => {
    const node: Record<string, unknown> = {};
    node['self'] = node;
    expect(estimateJsonBytes(node)).toBe(MAX_TOOL_RESULT_BYTES + 1);
  });

  test('measures a toJSON value by its serialized form', () => {
    const payload = { at: new Date(Date.UTC(2026, 0, 1)), pad: 'x' };
    expect(estimateJsonBytes(payload)).toBeGreaterThanOrEqual(
      Buffer.byteLength(JSON.stringify(payload), 'utf8'),
    );
  });
});

describe('boundToolResultData critical survival', () => {
  test('bounds an over-cap payload with undefined optional fields instead of throwing', () => {
    const payload = {
      alerts: [],
      optional: undefined,
      nested: { pending: undefined },
      pad: PAD,
    };
    const result = bounded(payload);
    expect(result.truncated).toBe(true);
    expect(result.limit).toBe(MAX_TOOL_RESULT_BYTES);
    expect(result.digest).toBe(
      canonicalHash(JSON.parse(JSON.stringify(payload))),
    );
  });

  test('keeps due herd care published under readiness', () => {
    const result = bounded({
      readiness: {
        herdCare: [
          { herdId: 'H-001', due: ['feed'] },
          { herdId: 'H-002', due: [] },
        ],
      },
      pad: PAD,
    });
    const herdCare = result.critical?.['herdCare'] as unknown[];
    expect(herdCare).toHaveLength(1);
    expect((herdCare[0] as { herdId: string }).herdId).toBe('H-001');
  });

  test('keeps due work orders and counts the slices it leaves out', () => {
    const result = bounded({
      day: 10,
      alerts: [
        { id: 'a-high', severity: 'high' },
        { id: 'a-low', severity: 'low' },
      ],
      workOrders: [
        { id: 'wo-paused', status: 'paused_operator', dueDay: 40 },
        { id: 'wo-due', status: 'queued', dueDay: 11 },
        { id: 'wo-far', status: 'queued', dueDay: 90 },
      ],
      notices: [{ id: 'n-1' }, { id: 'n-2' }],
      pad: PAD,
    });
    const critical = result.critical ?? {};
    const orders = (critical['workOrders'] ?? []) as { id: string }[];
    expect(orders.map((order) => order.id)).toEqual(['wo-paused', 'wo-due']);
    expect(critical['workOrdersOmitted']).toBe(1);
    expect(critical['workOrdersTotal']).toBe(3);
    expect(critical['noticesOmitted']).toBe(2);
    expect(critical['alertsOmitted']).toBe(1);
    expect(critical['alertsTotal']).toBe(2);
  });
});

describe('model-facing tool message bound', () => {
  const alerts = Array.from({ length: 8 }, (_, index) => ({
    id: `alert-${index}`,
    severity: 'critical',
    message: `critical alert ${index} ${'m'.repeat(120)}`,
    enablingTool: 'repair_machine',
    deadlineDay: 5 + index,
  }));
  const deadlines = Array.from({ length: 8 }, (_, index) => ({
    id: `deadline-${index}`,
    dueDay: 5 + index,
    daysUntil: index,
    enablingTool: 'get_upcoming_obligations',
  }));

  test('keeps digest, all critical ids and enabling tools when the envelope is cut', () => {
    const payload = JSON.stringify({
      ok: true,
      code: 'OK',
      data: { alerts, deadlines, bulk: PAD },
    });
    const message = boundConversationEnvelope(
      { ok: true, code: 'OK' },
      { alerts, deadlines, bulk: PAD },
      payload,
      MAX_TOOL_RESULT_PREVIEW_CHARS,
    );
    expect(message.length).toBeLessThanOrEqual(MAX_TOOL_RESULT_PREVIEW_CHARS);
    expect(message).not.toContain('…[truncated]');
    const parsed = JSON.parse(message) as {
      data: { truncated: boolean; digest: string; critical: unknown };
    };
    expect(parsed.data.truncated).toBe(true);
    expect(parsed.data.digest).toMatch(/^[0-9a-f]{64}$/);
    for (const alert of alerts) expect(message).toContain(alert.id);
    for (const deadline of deadlines) expect(message).toContain(deadline.id);
    expect(message).toContain('repair_machine');
  });

  test('a natural observation reaches the model with its alerts and deadlines', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    const data = observation.data as {
      alerts?: { id: string; severity?: string }[];
      deadlines?: { id: string }[];
    };
    const conversation = createProviderConversation(1);
    appendBatchResults(
      conversation.messages,
      [{ name: 'get_observation' }],
      [observation],
      [],
      false,
    );
    const message = conversation.messages[0]?.content ?? '';
    expect(message).toContain('"truncated"');
    expect(message).toContain('"digest"');
    const wakeWorthy = (data.alerts ?? []).filter(
      (alert) => alert.severity === 'high' || alert.severity === 'critical',
    );
    expect(wakeWorthy.length).toBeGreaterThan(0);
    for (const alert of wakeWorthy) expect(message).toContain(alert.id);
    for (const deadline of data.deadlines ?? []) {
      expect(message).toContain(deadline.id);
    }
  });
});

describe('orientation disclosure', () => {
  test('the prompt and the get_observation schema describe the cap and envelope', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const { prompt } = buildDayPrompt(session, 0);
    expect(prompt).toContain('524288');
    expect(prompt).toContain(
      '{truncated, bytes, limit, digest, critical, preview}',
    );
    const schema = providerToolsForSession(session).find(
      (tool) => tool.name === 'get_observation',
    );
    const description = (schema as { description?: string } | undefined)
      ?.description;
    expect(description).toContain('truncated');
    expect(description).toContain('digest');
  });
});

describe('bounded read transcript evidence', () => {
  test('records the digest, bytes and cap of a live bounded read', async () => {
    const run = await createRun({ seed: '1' });
    const baseField = run.state.fields[0];
    if (baseField === undefined) throw new Error('seed-1 farm has no field');
    const fields = Array.from({ length: 200 }, (_, index) => {
      const id = `F-${String(index).padStart(4, '0')}`;
      const copy = structuredClone(baseField) as {
        id: string;
        gridRef?: { fieldId: string };
      };
      copy.id = id;
      if (copy.gridRef !== undefined) copy.gridRef.fieldId = id;
      return copy;
    });
    (run as unknown as { state: typeof run.state }).state = {
      ...run.state,
      fields: fields as typeof run.state.fields,
    };
    const session = createSession(run);
    const result = await invokeTool(session, 'get_observation', {});
    const data = result.data as BoundedEnvelope;
    expect(data.truncated).toBe(true);
    const entry = session.transcript.at(-1);
    expect(entry?.resultDigest).toBe(data.digest);
    expect(entry?.resultBytes).toBe(data.bytes);
    expect(entry?.resultLimit).toBe(MAX_TOOL_RESULT_BYTES);
  });
});
