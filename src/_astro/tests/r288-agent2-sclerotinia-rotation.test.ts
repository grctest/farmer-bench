/** Round-288 agent-2 sweep: a sclerotinia host after a sclerotinia host carries a rotation warning. */
import { describe, expect, test } from 'bun:test';
import { rotationHint } from '../src/game/crop-plan.ts';

describe('sclerotinia rotation hint', () => {
  test('warns when a host crop follows a host crop', () => {
    const hint = rotationHint({
      id: 'F-1',
      cropId: 'sunflower',
      previousCropId: 'dry_bean',
    });
    expect(hint?.note).toContain(
      'sclerotinia host follows a sclerotinia host',
    );
  });

  test('does not warn on a non-host rotation', () => {
    const hint = rotationHint({
      id: 'F-1',
      cropId: 'corn',
      previousCropId: 'soybean',
    });
    expect(hint?.note ?? '').not.toContain('sclerotinia');
  });
});
