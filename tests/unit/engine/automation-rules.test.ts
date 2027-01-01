/** Standing Night rules: setting rules and executing irrigation at Night. */
import { describe, expect, test } from 'bun:test';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { MAX_AUTOMATION_RULES } from '../../../src/farmbench/engine/automation-assets.ts';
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

  test('the rule list is capped at the published maximum', async () => {
    const run = await createRun({ seed: 'automation-rule-cap' });
    const session = createSession(run);
    const realField = session.run.state.fields[0]?.id ?? 'F-001';
    const rules = Array.from(
      { length: MAX_AUTOMATION_RULES },
      (_unused, index) => ({
        id: `AUTO-CAP-${index}`,
        kind: 'irrigation_timer' as const,
        fieldId: index === 0 ? realField : `F-${index}`,
        enabled: true,
        triggerPct: 40,
        amount: 6,
        createdYearIndex: 0,
        createdDay: 1,
      }),
    );
    session.run = {
      ...session.run,
      state: { ...session.run.state, automation: { rules } },
    };
    const over = await invokeTool(session, 'set_automation', {
      ruleType: 'frost_heater',
      fieldId: realField,
      ruleId: 'AUTO-NEW',
      triggerPct: 40,
      amount: 6,
    });
    expect(over.code).toBe('RECORD_CAP_EXCEEDED');
    expect(session.run.state.automation?.rules.length).toBe(
      MAX_AUTOMATION_RULES,
    );
    // Overwriting an existing id at the cap is still allowed.
    const overwrite = await invokeTool(session, 'set_automation', {
      ruleType: 'irrigation_timer',
      fieldId: realField,
      ruleId: 'AUTO-CAP-0',
      triggerPct: 50,
      amount: 6,
    });
    expect(overwrite.code).toBe('OK');
    expect(session.run.state.automation?.rules.length).toBe(
      MAX_AUTOMATION_RULES,
    );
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

  test('no rules still stamps the Night pass with no executions', async () => {
    const run = await createRun({ seed: 'automation-empty' });
    const result = runNightAutomations(run.state, {
      ...run.state.clock,
      phase: 'night' as const,
    });
    expect(result.executions).toEqual([]);
    expect(result.state.extendedSystems?.lastAutomationNight).toEqual({
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
      executions: [],
    });
    expect(result.state.workOrders).toEqual(run.state.workOrders);
  });
});
