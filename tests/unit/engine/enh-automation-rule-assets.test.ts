/**
 * Automation rules are engine assets: the status tool projects the engine's
 * own rule/asset list read-only, the security camera stays notice-only, and
 * sensor resale/reassignment is reported as unsupported.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  AUTOMATION_ASSET_EFFECTS,
  AUTOMATION_EXCHANGE_CAPABILITIES,
  automationRuleAssets,
  sellAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { AUTOMATION_RULE_KINDS } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { operationsToolEntries } from '../../../src/farmbench/tools/registry/operations.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

interface AutomationStatusData {
  readonly rules: readonly { readonly id: string }[];
  readonly ruleAssets: ReturnType<typeof automationRuleAssets>;
  readonly assetEffects: typeof AUTOMATION_ASSET_EFFECTS;
  readonly exchange: typeof AUTOMATION_EXCHANGE_CAPABILITIES;
  readonly security: {
    readonly cameraEffect: string;
    readonly note: string;
  };
}

function status(state: FarmState = base): AutomationStatusData {
  const entry = operationsToolEntries.find(
    (item) => item.tool.name === 'get_automation_status',
  );
  if (entry === undefined) throw new Error('missing get_automation_status');
  const result = entry.tool.invoke(state, {}, undefined);
  expect(result.code).toBe('OK');
  return result.data as AutomationStatusData;
}

// @lat: [[unit-engine#Engine unit tests#Automation rule assets]]
describe('automation rule assets', () => {
  test('the status rule list equals the engine asset rules', () => {
    const data = status();
    expect(data.ruleAssets).toEqual(automationRuleAssets());
    expect(new Set(data.ruleAssets.map((rule) => rule.ruleKind))).toEqual(
      new Set(AUTOMATION_RULE_KINDS),
    );
  });

  test('persisted rules are listed unchanged and never extend the asset list', () => {
    const state: FarmState = {
      ...base,
      automation: {
        rules: [
          {
            id: 'RULE-SEC',
            kind: 'security',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const data = status(state);
    expect(data.rules.map((rule) => rule.id)).toEqual(['RULE-SEC']);
    expect(data.ruleAssets).toEqual(automationRuleAssets());
  });

  test('effect classes cover every asset kind and keep the camera notice-only', () => {
    const data = status();
    expect(data.assetEffects).toEqual(AUTOMATION_ASSET_EFFECTS);
    expect(AUTOMATION_ASSET_EFFECTS.security_camera).toBe('notice_only');
    expect(data.security.cameraEffect).toBe('notice_only');
    expect(data.security.note).toContain('does not directly reduce theft');
    const camera = applyAutomationEffect(base, 'security_camera', base.clock);
    expect(camera.state).toBe(base);
    expect(camera.notes.map((note) => note.code)).toEqual([
      'AUTOMATION_SECURITY_MONITORED',
    ]);
    expect(camera.notes[0]?.message).toContain('notice alone changes no state');
    const generator = applyAutomationEffect(
      base,
      'generator_auto_transfer',
      base.clock,
    );
    expect(generator.state).toBe(base);
    expect(generator.notes[0]?.code).toBe('AUTOMATION_GENERATOR_READY');
  });

  test('exchange capabilities expose only engine-backed verbs', () => {
    const data = status();
    expect(data.exchange).toEqual(AUTOMATION_EXCHANGE_CAPABILITIES);
    expect(typeof sellAutomationAsset).toBe('function');
    expect(AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetResale).toBe(true);
    expect(AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetReassignment).toBe(
      false,
    );
    // No engine seam exists for sensor resale or reassignment.
    expect(AUTOMATION_EXCHANGE_CAPABILITIES.sensorResale).toBe(false);
    expect(AUTOMATION_EXCHANGE_CAPABILITIES.sensorReassignment).toBe(false);
  });
});
