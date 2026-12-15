import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type SessionDetailView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Degenerate-input and non-finite probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Number edge drill on the Fields desk. It
 * offers a zero-acre field, an empty pen, and a number input that accepts text
 * like NaN or Infinity. Each attempt shows the rejection, the field's unchanged
 * value and the score witness. The season summary shows NAV with an "all values
 * finite" check.
 */
const prompt = loadPrompt('testing_prompts/57-degenerate-input-and-non-finite-probe.md');

/** The Fields desk is where the Number edge drill would live. */
async function openFields(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Quick actions').first()).toBeVisible();
  return office;
}

interface SpatialSlice {
  readonly liveChecksum?: string;
}

function spatialOf(detail: SessionDetailView): SpatialSlice | undefined {
  return (detail.context as unknown as { spatial?: SpatialSlice }).spatial;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A zero-acre harvest mints no negative or non-finite lot value.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Number edge drill and no zero-acre harvest case, so the lot value minted from one cannot be inspected',
    );
    await expect(office.getByText(/zero acres will be refused/i)).toBeVisible();
  });

  test('A zero-head cohort produces no division by zero and no `NaN` health.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no empty-pen edge case and no per-head or health readout for a zero-head cohort',
    );
    await expect(office.getByText(/no animals.*per-head/i)).toBeVisible();
  });

  test('`NaN`, `Infinity`, fractional kilograms and unsafe integers are rejected at the schema boundary.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 1.5 },
        },
      ]);
      const after = await sessionDetail(request, sessionId);
      if (!result.ok) {
        expect(
          spatialOf(after)?.liveChecksum,
          'a rejected degenerate argument leaves the state unchanged',
        ).toBe(spatialOf(before)?.liveChecksum);
      } else {
        test.fail(
          true,
          'gap: the schema accepted a fractional wake_in_days (1.5) instead of rejecting it at the boundary',
        );
        expect(result.ok).toBe(false);
      }
    } finally {
      await stopSession(request, sessionId);
    }
    const office = await openFields(page);
    test.fail(
      true,
      'gap: the Guided Farm offers no number field that accepts NaN or Infinity text, so those boundary rejections cannot be exercised from the UI',
    );
    await expect(office.getByText(/NaN is not a number the farm can use/i)).toBeVisible();
  });

  test('The canonical hash never produces a stable poisoned value.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: { amount: 'NaN' } },
      ]);
      expect(result.ok, 'the degenerate call is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        spatialOf(after)?.liveChecksum,
        'the canonical hash is unchanged, not poisoned',
      ).toBe(spatialOf(before)?.liveChecksum);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('NAV and the terminal outcome stay finite and reconcilable after every probe.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: no season summary with a finite badge or a NAV reconciliation is shown after a probe',
    );
    await expect(office.getByText(/all values finite/i)).toBeVisible();
  });

  test('No player surface ever renders `NaN`, `Infinity` or a negative lot; a non-finite result reads "unavailable" with its source.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText(/NaN|Infinity/)).toHaveCount(0);
    test.fail(
      true,
      'gap: no non-finite result can occur on the desk, so the "unavailable with its source" state is not rendered anywhere',
    );
    await expect(office.getByText(/unavailable - .*source/i)).toBeVisible();
  });

  test('The number field keeps an invalid entry as text with a specific error, its allowed range and unit, and never silently clamps to a "better" number.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: no number field on the desk keeps invalid text with an error, a range and a unit; action inputs are not exposed as a standalone edge drill',
    );
    await expect(office.getByText(/allowed range and unit/i)).toBeVisible();
  });

  test('The rejection receipt stays with the unchanged hash and NAV witnesses and a next valid action.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no rejection card carrying the unchanged hash and NAV witnesses plus a next valid action',
    );
    await expect(office.getByRole('button', { name: /try a valid value/i })).toBeVisible();
  });

  test('The unsafe-integer limit is shown as a labelled boundary, not a magic number.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: the safe-integer boundary is never shown or labelled on any player surface',
    );
    await expect(office.getByText(/largest exact integer/i)).toBeVisible();
  });

  test('At 360 px the witness footer does not overflow, and a test asserts a zero-acre harvest mints no lot.', async ({
    page,
  }) => {
    const office = await openFields(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no witness footer and no zero-acre harvest case; only the Fields desk itself can be checked at 360 px',
    );
    await expect(office.getByText(/lot count witness/i)).toBeVisible();
  });
});
