/** Wave 6: contractor work-order legality and provider schema parity. */
import { describe, expect, test } from 'bun:test';
import { sharedAjv } from '../../../src/farmbench/catalog/validate.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: 'wave6-tool-contract-parity' });

function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
}

function exportedSchema(name: string): Record<string, unknown> {
  const schema = exportToolSchemas().find(
    (entry) => entry.name === name,
  )?.inputSchema;
  if (schema === undefined) throw new Error(`no exported schema for ${name}`);
  return schema;
}

// @lat: [[unit-tools#Tool unit tests#wave6-tool-contract-parity]]
describe('wave 6 tool contract parity', () => {
  test('immediate contractor spray records a work order the invariants accept', async () => {
    const session = createSession(await createRun({ seed: 'wave6-a' }));
    const ordered = await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 200,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(ordered.code);
    const advanced = await invokeTool(session, 'advance_one_day');
    expect(advanced.code).toBe('OK');
    const ppe = await invokeTool(session, 'buy_ppe', {
      ppeId: 'applicator_respirator',
      quantity: 1,
    });
    expect(ppe.code).toBe('OK');
    const before = session.run.state.workOrders.length;
    const cashBefore = session.run.state.finance.cashCents;
    const hired = await invokeTool(session, 'hire_contractor', {
      service: 'spraying',
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    });
    expect(hired.code).toBe('OK');
    expect(session.run.state.workOrders.length).toBe(before + 1);
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - (hired.data as { costCents: number }).costCents,
    );
    const order = session.run.state.workOrders.at(-1);
    expect(order?.machineId).toBeNull();
    expect(order?.operatorId).toBeNull();
    assertStateInvariants(session.run.state);
  });

  test('list_machine_auction admits the reserve it reads', () => {
    const auction = tool('list_machine_auction');
    expect(
      validateToolArgs(auction, {
        machineId: 'T-1',
        reservePriceCents: 500_000,
      }).ok,
    ).toBe(true);
    const validate = sharedAjv.compile(exportedSchema('list_machine_auction'));
    expect(validate({ machine_id: 'T-1', reserve_price_cents: 500_000 })).toBe(
      true,
    );
  });

  test('buy_livestock schema agrees with the speciesId handler read', () => {
    const livestock = tool('buy_livestock');
    expect(
      validateToolArgs(livestock, { speciesId: 'dairy_cow', head: 6 }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(livestock, { species: 'dairy_cow', head: 6 }).ok,
    ).toBe(true);
    expect(validateToolArgs(livestock, { speciesId: 'dairy_cow' }).ok).toBe(
      false,
    );
  });

  test('get_force_majeure admits and echoes caller tick claims as ignored', () => {
    const forceMajeure = tool('get_force_majeure');
    const args = {
      trafficabilityZeroTicks: 0,
      windowTicks: 99,
      filed: false,
    };
    expect(validateToolArgs(forceMajeure, args).ok).toBe(true);
    const result = forceMajeure.invoke(run.state, args, { seed: 'wave6-fm' });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toEqual(['trafficabilityZeroTicks', 'windowTicks', 'filed']);
  });

  test('get_waste_status admits the collectionDay it advertises', () => {
    const waste = tool('get_waste_status');
    expect(validateToolArgs(waste, { collectionDay: 100 }).ok).toBe(true);
    const properties = exportedSchema('get_waste_status')[
      'properties'
    ] as Record<string, unknown>;
    expect(Object.hasOwn(properties, 'collectionDay')).toBe(true);
    const result = waste.invoke(
      run.state,
      { collectionDay: 100 },
      { seed: 'wave6-waste' },
    );
    expect(result.code).toBe('OK');
    expect(
      (result.data as { collectionDaySource?: string }).collectionDaySource,
    ).toBe('caller');
  });
});
