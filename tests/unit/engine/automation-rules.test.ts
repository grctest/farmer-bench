/** Standing Night rules: setting rules and executing irrigation at Night. */
import { describe, expect, test } from 'bun:test';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#automation-rules]]
describe('Night automation rules', () => {
  test('set_automation stores a bounded rule and cancel removes it', async () => {
    const run = await createRun({ seed: 'automation-rule' });
    const session = createSession(run);
    const set = await invokeTool(session, 'set_automation', {
      ruleType: 'irrigation_timer',
      fieldId: 'F-001',
      triggerPct: 40,
      amount: 6,
    });
    expect(set.code).toBe('OK');
    expect(session.run.state.automation?.rules.length).toBe(1);
    const bad = await invokeTool(session, 'set_automation', {
      ruleType: 'not_a_rule',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });

  test('irrigation rule proposes a work order when soil moisture is low', async () => {
    const run = await createRun({ seed: 'automation-irrigation' });
    const dry = {
      ...run.state,
      fields: run.state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              soil: {
                ...field.soil,
                waterMm: field.soil.wiltingPointMm,
              },
            }
          : field,
      ),
      automation: {
        rules: [
          {
            id: 'AUTO-TEST',
            kind: 'irrigation_timer' as const,
            fieldId: run.state.fields[0]?.id ?? 'F-001',
            enabled: true,
            triggerPct: 40,
            amount: 6,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const before = dry.workOrders.length;
    const result = runNightAutomations(dry, {
      ...dry.clock,
      phase: 'night' as const,
      day: 200,
      ticks: 800,
    });
    expect(result.executions.length).toBe(1);
    expect(result.executions[0]?.applied).toBe(true);
    expect(result.state.workOrders.length).toBe(before + 1);
    expect(result.state.workOrders.at(-1)?.operation).toBe('irrigate_run');
  });

  test('no rules is a strict no-op', async () => {
    const run = await createRun({ seed: 'automation-empty' });
    const result = runNightAutomations(run.state, {
      ...run.state.clock,
      phase: 'night' as const,
    });
    expect(result.state).toBe(run.state);
    expect(result.executions).toEqual([]);
  });
});
