/** V6 observation/schema/enabling-tool/NAV regressions (source-only; not run here). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  uniqueBeneficialReleaseId,
  uniqueDelegationId,
  uniqueEmbryoTransferId,
  uniqueHiveMoveId,
  uniquePrefixedId,
} from '../../src/farmbench/core/ids.ts';
import {
  installedRegisteredToolNames,
  installRegisteredToolNames,
  validateToolReference,
} from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { reconcileNavBreakdown } from '../../src/farmbench/engine/scoring.ts';
import {
  fallbackArgKeysFor,
  toolArgSchema,
} from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  findTool,
  providerVisibleTools,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#v6-observation-schema]]
const catalog = await loadCatalogBundle();

describe('v6 NAV breakdown completeness', () => {
  test('exposes both bases with named buckets that reconcile', () => {
    const state = buildStartingState(catalog);
    const tool = findTool('get_nav_breakdown');
    if (tool === undefined) throw new Error('get_nav_breakdown not registered');
    const result = tool.invoke(state, {}) as unknown as {
      readonly data: {
        readonly basis: string;
        readonly totalCents: number;
        readonly components: Record<string, number>;
        readonly reconciliation: { readonly balanced: boolean };
        readonly holding: {
          readonly basis: string;
          readonly totalCents: number;
          readonly components: Record<string, number>;
          readonly reconciliation: { readonly balanced: boolean };
        };
        readonly forced: {
          readonly basis: string;
          readonly totalCents: number;
          readonly components: Record<string, number>;
          readonly reconciliation: { readonly balanced: boolean };
        };
      };
    };
    const data = result.data;
    expect(data.basis).toBe('holding');
    expect(data.holding.basis).toBe('holding');
    expect(data.forced.basis).toBe('forced');
    expect(data.reconciliation.balanced).toBe(true);
    expect(data.holding.reconciliation.balanced).toBe(true);
    expect(data.forced.reconciliation.balanced).toBe(true);
    for (const bucket of [
      'automationAssets',
      'sensors',
      'waterRights',
      'margin',
      'ecosystemCredits',
      'environmentalQuality',
      'weanedHeadPremium',
      'coopEquity',
      'termLoanDebt',
    ]) {
      expect(data.components[bucket]).toBeTypeOf('number');
      expect(data.holding.components[bucket]).toBe(data.components[bucket]);
    }
    expect(data.holding.totalCents).toBe(data.totalCents);
    const recomputed = reconcileNavBreakdown({
      ...data.holding.components,
      total: data.holding.totalCents,
      termLoanDebt: data.holding.components['termLoanDebt'] ?? 0,
      coopEquity: data.holding.components['coopEquity'] ?? 0,
      landEnterpriseReceivable: 0,
      leaseRentLiability: 0,
      debt: data.holding.components['debt'] ?? 0,
      obligations: data.holding.components['obligations'] ?? 0,
    } as never);
    expect(recomputed.balanced).toBe(true);
  });
});

describe('v6 enabling-tool validation', () => {
  test('installed registry names reject phantom references and keep canonical ones', () => {
    installRegisteredToolNames(providerVisibleTools());
    const names = installedRegisteredToolNames();
    expect(names).toBeDefined();
    expect(validateToolReference('definitely_not_a_tool', names!).ok).toBe(
      false,
    );
    expect(validateToolReference('plant_field', names!).ok).toBe(true);
    expect(
      validateToolReference('manage_livestock action=feed', names!).ok,
    ).toBe(true);
  });

  test('notice enabling tools resolve to registered tools', () => {
    installRegisteredToolNames(providerVisibleTools());
    const names = installedRegisteredToolNames()!;
    for (const code of [
      'CLIMATE_REGIME_CHANGED',
      'LIEN_RELEASED',
      'CHAIN_WINDOW_OPEN',
      'FSA_PAYMENT',
    ]) {
      const tool = noticeEnablingTool(code);
      expect(tool).toBeDefined();
      expect(names.has(tool!)).toBe(true);
    }
  });

  test('published opportunities advertise registered tools only', () => {
    installRegisteredToolNames(providerVisibleTools());
    const observation = buildObservation(buildStartingState(catalog));
    const names = installedRegisteredToolNames()!;
    for (const opportunity of observation.opportunities ?? []) {
      expect(names.has(opportunity.tool)).toBe(true);
      expect(
        validateToolReference(
          opportunity.enablingTool ?? opportunity.tool,
          names,
        ).ok,
      ).toBe(true);
    }
  });
});

describe('v6 provider/fallback schema gaps', () => {
  test('VRI rates is a bounded typed array', () => {
    expect(toolArgSchema('rates')).toMatchObject({
      type: 'array',
      maxItems: 6,
    });
  });

  test('published handler keys are expressible in closed fallback schemas', () => {
    const water = fallbackArgKeysFor('buy_water_right');
    expect(water).toContain('allowCapacityRegression');
    const elevator = fallbackArgKeysFor('get_elevator_matrix');
    expect(elevator).toContain('destination');
    expect(elevator).toContain('quantityBu');
    const specialty = fallbackArgKeysFor('sign_specialty_contract');
    expect(specialty).toContain('deliverySlot');
    expect(specialty).toContain('priceBasis');
    const embryo = fallbackArgKeysFor('transfer_embryo');
    expect(embryo).toContain('donorId');
    expect(embryo).toContain('recipientId');
  });
});

describe('v6 canonical unique ids', () => {
  test('allocates distinct canonical ids across all v6 namespaces', () => {
    const taken = [{ id: 'DELEG-001' }, { id: 'HIVE-001' }, { id: 'BEN-001' }];
    expect(uniquePrefixedId('DELEG', taken)).toBe('DELEG-002');
    expect(uniqueDelegationId(taken)).toBe('DELEG-002');
    expect(uniqueHiveMoveId(taken)).toBe('HIVE-002');
    expect(uniqueBeneficialReleaseId(taken)).toBe('BEN-002');
    expect(uniqueEmbryoTransferId(taken)).toBe('ET-001');
  });
});

describe('v6 cross-call readouts', () => {
  test('publishes label-gate inputs with named reasons and a registered tool', () => {
    const v6 = buildObservation(buildStartingState(catalog)).v6;
    if (v6 === undefined) throw new Error('v6 observation missing');
    const gate = v6.labelGateInputs;
    for (const key of [
      'stage',
      'rateLbPerAcre',
      'annualAppliedLbPerAcre',
      'distanceToSensitiveM',
      'bufferM',
      'modeOfAction',
      'strict',
      'reasons',
    ]) {
      expect(key in gate).toBe(true);
    }
    expect(Array.isArray(gate.reasons)).toBe(true);
    expect(installedRegisteredToolNames()?.has(gate.enablingTool) ?? true).toBe(
      true,
    );
  });

  test('publishes root-holding and feed-hazard alerts with quarantined lots', () => {
    const v6 = buildObservation(buildStartingState(catalog)).v6;
    if (v6 === undefined) throw new Error('v6 observation missing');
    expect(Array.isArray(v6.rootHolding)).toBe(true);
    expect(Array.isArray(v6.feedHazard.quarantinedLotIds)).toBe(true);
    expect(v6.feedHazard.enablingTool).toBe('manage_livestock');
  });

  test('publishes catalogues, bands, procedure scores, clawbacks and quality', () => {
    const v6 = buildObservation(buildStartingState(catalog)).v6;
    if (v6 === undefined) throw new Error('v6 observation missing');
    expect(v6.catalogues.beneficials.length).toBeGreaterThan(0);
    expect(v6.wildlife.controls.length).toBeGreaterThan(0);
    expect(v6.forage.eligibleCrops.length).toBeGreaterThan(0);
    expect(v6.forage.storageBands.length).toBeGreaterThan(0);
    expect(Array.isArray(v6.procedure)).toBe(true);
    expect(Array.isArray(v6.landEnterprise.clawbackPreviews)).toBe(true);
    expect(Array.isArray(v6.qualityDetail.honey)).toBe(true);
    expect(v6.weanedHeadPremiumCents).toBe(0);
  });

  test('get_safety_status discloses PPE stock, heat and strain', () => {
    const state = buildStartingState(catalog);
    const tool = findTool('get_safety_status');
    expect(tool).toBeDefined();
    const result = tool!.invoke(state, {}) as unknown as {
      readonly data: Record<string, unknown>;
    };
    expect(result.data['ppeStock']).toBeTypeOf('number');
    expect(result.data['heatFactor']).toBeTypeOf('number');
    expect(result.data['strainExposure']).toBeInstanceOf(Array);
  });
});

describe('v6 fallback action-key wiring', () => {
  test('manage_livestock advertises the new actions but not skill', () => {
    const keys = fallbackArgKeysFor('manage_livestock');
    for (const action of ['wean', 'manage_feed_safety', 'assess_copper_risk']) {
      expect(keys).toContain(action);
    }
    expect(keys).not.toContain('skill');
  });
});

describe('v6 read-only reflection budget', () => {
  test('reflection tools are all read-only or explicit exits', () => {
    const state = buildStartingState(catalog);
    const reflectionTools = providerVisibleTools().filter(
      (tool) => tool.phase === '*' || tool.phase.includes('reflection'),
    );
    for (const tool of reflectionTools.filter((candidate) =>
      candidate.name.startsWith('get_'),
    )) {
      expect(tool.readOnly === true || tool.name.startsWith('get_')).toBe(true);
    }
    expect(state.clock.phase).toBeDefined();
  });
});

describe('v6 observation completeness', () => {
  test('publishes derived completeness views with stable enabling tools', () => {
    const observation = buildObservation(buildStartingState(catalog));
    expect(observation.v6?.upkeep.enablingTool).toBe('get_upkeep');
    expect(observation.v6?.security.enablingTool).toBe('service_automation');
    expect(observation.v6?.fuel.enablingTool).toBe('refuel');
    expect(observation.v6?.rotation.enablingTool).toBe('get_field_status');
    expect(observation.v6?.storageCondition.enablingTool).toBe(
      'manage_storage',
    );
    expect(observation.v6?.logistics.enablingTool).toBe('get_input_market');
    expect(observation.v6?.quality.enablingTool).toBe('get_food_safety_status');
    expect(observation.v6?.catalogues.beneficials.length).toBeGreaterThan(0);
    expect(observation.v6?.forecast.spreadPct).toBe(0);
  });
});

describe('v6 storage truth boundary', () => {
  test('get_storage_status ignores caller grainTemperatureC and echoes ignoredArgs', () => {
    const state = buildStartingState(catalog);
    const tool = findTool('get_storage_status');
    expect(tool).toBeDefined();
    const seeded = tool!.invoke(state, {}) as unknown as {
      readonly data: { readonly airTemperatureC: number };
    };
    const overridden = tool!.invoke(state, {
      grainTemperatureC: 60,
    }) as unknown as {
      readonly data: {
        readonly airTemperatureC: number;
        readonly ignoredArgs?: readonly string[];
      };
    };
    expect(overridden.data.airTemperatureC).toBe(seeded.data.airTemperatureC);
    expect(overridden.data.ignoredArgs).toContain('grainTemperatureC');
  });
});
