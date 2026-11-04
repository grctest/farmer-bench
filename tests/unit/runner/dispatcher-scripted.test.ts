import { describe, expect, test } from 'bun:test';
import { runDispatcherNoopYear } from '../../../src/farmbench/runner/dispatcher-scripted.ts';

describe('dispatcher scripted driver', () => {
  test('completes a no-op year', async () => {
    const result = await runDispatcherNoopYear('dispatcher-noop');
    expect(result.steps).toBe(1460);
    expect(result.finalHash).toBeTruthy();
  });
});
