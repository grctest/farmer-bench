/** open_option position ids: caller ids are validated unique, auto ids stay monotonic. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-option-position-id]]
function openOption(
  state: FarmState,
  args: Record<string, unknown>,
  context: unknown,
) {
  const tool = findTool('open_option');
  if (tool === undefined) throw new Error('open_option is not registered');
  return tool.invoke(state, args, context as never);
}

function optionArgs(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    contractId: 'opt-corn-call-dec',
    side: 'long',
    quantity: 1_000,
    strikeCentsPerUnit: 500,
    expiresDay: 320,
    ...overrides,
  };
}

function positionIdOf(result: { data?: unknown }): string {
  const data = result.data as { position?: { id?: string } } | undefined;
  const id = data?.position?.id;
  if (id === undefined) throw new Error('result carries no position id');
  return id;
}

function sequenceOf(id: string): number {
  const sequence = Number(id.slice(id.lastIndexOf('-') + 1));
  if (!Number.isSafeInteger(sequence)) {
    throw new Error(`position id ${id} has no numeric sequence`);
  }
  return sequence;
}

describe('open_option position ids', () => {
  test('a caller-supplied unique id is accepted and kept', async () => {
    const run = await createRun({ seed: 'enh-option-position-id-unique' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = openOption(
      run.state,
      optionArgs({ positionId: 'OPT-CALLER-UNIQUE' }),
      context,
    );
    expect(opened.code).toBe('OK');
    expect(positionIdOf(opened)).toBe('OPT-CALLER-UNIQUE');
    expect(
      opened.state.options?.positions?.map((position) => position.id),
    ).toEqual(['OPT-CALLER-UNIQUE']);
    expect(() => assertStateInvariants(opened.state)).not.toThrow();
  });

  test('auto ids advance monotonically above every retained id', async () => {
    const run = await createRun({ seed: 'enh-option-position-id-mono' });
    const context = { catalog: run.catalog, seed: run.seed };
    const first = openOption(run.state, optionArgs(), context);
    expect(first.code).toBe('OK');
    const second = openOption(first.state, optionArgs(), context);
    expect(second.code).toBe('OK');
    const firstId = positionIdOf(first);
    const secondId = positionIdOf(second);
    expect(secondId).not.toBe(firstId);
    expect(sequenceOf(secondId)).toBeGreaterThan(sequenceOf(firstId));
    // A supplied numeric id raises the high-water: the next auto id is above it.
    const caller = openOption(
      second.state,
      optionArgs({ positionId: 'OPT-9-9-41' }),
      context,
    );
    expect(caller.code).toBe('OK');
    const auto = openOption(caller.state, optionArgs(), context);
    expect(auto.code).toBe('OK');
    expect(sequenceOf(positionIdOf(auto))).toBe(
      Math.max(sequenceOf(secondId), 41) + 1,
    );
    expect(() => assertStateInvariants(auto.state)).not.toThrow();
  });

  test('a duplicate id is refused with the existing position and unchanged state', async () => {
    const run = await createRun({ seed: 'enh-option-position-id-dup' });
    const context = { catalog: run.catalog, seed: run.seed };
    const first = openOption(
      run.state,
      optionArgs({ positionId: 'OPT-DUP' }),
      context,
    );
    expect(first.code).toBe('OK');
    const stateBefore = first.state;
    const cashBefore = stateBefore.finance.cashCents;
    const duplicate = openOption(
      stateBefore,
      optionArgs({ positionId: 'OPT-DUP' }),
      context,
    );
    expect(duplicate.code).toBe('VALIDATION_ERROR');
    expect(duplicate.state).toBe(stateBefore);
    expect(duplicate.state.finance.cashCents).toBe(cashBefore);
    expect(duplicate.state.options?.positions).toHaveLength(1);
    expect(duplicate.data).toMatchObject({
      positionId: 'OPT-DUP',
      reason: 'position id is already in use',
      existingPosition: { id: 'OPT-DUP', store: 'options', status: 'open' },
      enablingTool: 'open_option',
    });
    expect(() => assertStateInvariants(duplicate.state)).not.toThrow();
  });

  test('a settled position id is still reserved', async () => {
    const run = await createRun({ seed: 'enh-option-position-id-settled' });
    const context = { catalog: run.catalog, seed: run.seed };
    const first = openOption(
      run.state,
      optionArgs({ positionId: 'OPT-SETTLED' }),
      context,
    );
    expect(first.code).toBe('OK');
    const settle = findTool('settle_option');
    if (settle === undefined) {
      throw new Error('settle_option is not registered');
    }
    const settled = settle.invoke(
      first.state,
      { positionId: 'OPT-SETTLED' },
      context as never,
    );
    expect(settled.code).toBe('OK');
    const reused = openOption(
      settled.state,
      optionArgs({ positionId: 'OPT-SETTLED' }),
      context,
    );
    expect(reused.code).toBe('VALIDATION_ERROR');
    expect(reused.state).toBe(settled.state);
    const existing = (
      reused.data as { existingPosition?: { id?: string; status?: string } }
    ).existingPosition;
    expect(existing?.id).toBe('OPT-SETTLED');
    expect(existing?.status).not.toBe('open');
  });

  test('an id held by a futures position is refused', async () => {
    const run = await createRun({ seed: 'enh-option-position-id-futures' });
    const context = { catalog: run.catalog, seed: run.seed };
    const market = run.state.market ?? createMarketState();
    const withFutures: FarmState = {
      ...run.state,
      market: {
        ...market,
        positions: [
          ...(market.positions ?? []),
          {
            id: 'FUT-COLLIDE',
            crop: 'corn',
            expiryDay: 300,
            expiryYearIndex: run.state.clock.yearIndex,
            quantityBu: 1_000,
            side: 'short',
            entryPriceCents: 500,
            marginCents: 1_000,
          },
        ],
      },
    };
    const opened = openOption(
      withFutures,
      optionArgs({ positionId: 'FUT-COLLIDE' }),
      context,
    );
    expect(opened.code).toBe('VALIDATION_ERROR');
    expect(opened.state).toBe(withFutures);
    expect(opened.data).toMatchObject({
      positionId: 'FUT-COLLIDE',
      existingPosition: { id: 'FUT-COLLIDE', store: 'futures' },
      enablingTool: 'open_option',
    });
  });

  test('malformed ids are refused before any state change', async () => {
    const run = await createRun({ seed: 'enh-option-position-id-bad' });
    const context = { catalog: run.catalog, seed: run.seed };
    for (const positionId of ['   ', `OPT-${'X'.repeat(61)}`]) {
      const refused = openOption(
        run.state,
        optionArgs({ positionId }),
        context,
      );
      expect(refused.code).toBe('VALIDATION_ERROR');
      expect(refused.state).toBe(run.state);
      expect(refused.data).toMatchObject({
        positionId,
        enablingTool: 'open_option',
      });
    }
  });
});
