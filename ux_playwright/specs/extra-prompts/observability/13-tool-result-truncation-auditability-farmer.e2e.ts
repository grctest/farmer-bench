import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  closeAction,
  createSession,
  openOffice,
  runAction,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Tool-result-truncation-auditability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Large Read card on the farm desk, the
 * field-zone read result, the critical-only view, the digest chip, the preview
 * drawer, and the "narrow this read" action. A journal note whenever a read was
 * bounded, with a link to the receipt.
 *
 * Analysis (Partially supported): the engine already bounds oversized reads
 * with a conservative estimator, a canonical digest and a decision-critical
 * slice, and the outcome banner renders bytes, limit, digest and preview; but
 * the critical slice is dropped before it reaches the UI, the preview is
 * clipped to 200 characters, and there is no Large Read card, digest verify,
 * narrow or page action, cached-view bound or journal receipt.
 */
const prompt = loadPrompt('extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md');

/** Run the clock action so a real outcome receipt is on screen. */
async function advanceReceipt(page: Page): Promise<string> {
  await page.getByRole('tab', { name: /Move the clock/ }).click();
  const receipt = await runAction(page, 'advance-phase');
  expect(receipt).toMatch(/That is (done|the answer)/);
  return receipt;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A bounded read states the size limit and that it was shortened before the player relies on it.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    await closeAction(page);
    test.fail(
      true,
      'gap: there is no Large Read card and no size-limit line; truncation metadata is only rendered inside an action receipt when the engine actually bounds a result, which no guided surface triggers on demand',
    );
    await expect(page.getByText(/This read was shortened/)).toBeVisible();
  });

  test('The receipt carries `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: no receipt strip with those six fields exists; OutcomeBanner can show bytes/limit/digest/preview for a bounded result, but nothing triggers a bounded read and the critical count is never rendered',
    );
    await expect(page.getByText(/critical count/i)).toBeVisible();
  });

  test('The digest can be recomputed and compared against the original.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: the digest is only ever printed as text in an outcome receipt - there is no verify action and no recomputation against the original read',
    );
    await expect(
      page.getByRole('button', { name: /verify digest/i }),
    ).toBeVisible();
  });

  test('Critical alerts, deadlines and enabling tools survive truncation, and any loss is named.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: no critical panel or loss flag exists on any surface; a truncation block lists bytes/limit/digest only, never which critical field was kept or lost - the engine\'s critical object is dropped by primitiveDetails',
    );
    await expect(page.getByText(/critical.*(kept|survived)/i)).toBeVisible();
  });

  test('The size estimate is conservative: an under-cap estimate guarantees an under-cap payload.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: the estimate is an engine-internal pre-serialization over-count; the UI never shows an estimate, so its conservatism cannot be observed or trusted from a player surface',
    );
    await expect(page.getByText(/estimated size/i)).toBeVisible();
  });

  test('Cached observations after the read respect the same bound and digest.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: there is no bounded read, so no cached observation follows one and no bound or digest is shown beside a cached view - the observation is replaced wholesale on refresh',
    );
    await expect(page.getByText(/cached view/i)).toBeVisible();
  });

  test('The player can narrow or page the read to see the rest.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-large-read',
    });
    try {
      // The engine really pages a wide read: a capped page reports a next
      // cursor the player could follow.
      const first = await submitTurn(page.request, sessionId, [
        { name: 'get_management_zones', args: { limit: 25 } },
      ]);
      expect(first.ok, 'the engine can page a wide zone read').toBe(true);
      expect(first.results[0]?.details?.['total']).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the engine pages wide reads, but the UI has no page controls and no "narrow this read" action on a result',
    );
    await expect(office.getByRole('button', { name: /next page/i })).toBeVisible();
  });

  test('The receipt strip shows bytes, limit, digest, critical count and preview length, with readable units and the exact number on expand.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: no receipt strip exists; an outcome receipt can print bytes of limit and a digest, but never the critical count or preview length, and there is no expand for the exact byte number',
    );
    await expect(page.getByText(/preview length/i)).toBeVisible();
  });

  test('The narrow form uses a zone picker and a bounded page size with a default, and previews the next estimated size.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Grid telemetry' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no narrow form, no zone picker for it and no page-size field with a default or estimated next size',
    );
    await expect(
      office.getByRole('combobox', { name: /zone/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /page size/i }),
    ).toBeVisible();
  });

  test('A zero critical count reads "none survived" and names any lost item, never an empty panel.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: there is no critical panel at all, so its zero state and lost-item naming are never rendered',
    );
    await expect(page.getByText('none survived')).toBeVisible();
  });

  test('At 360 px the card and preview drawer have no horizontal overflow and receipt actions keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no Large Read card or preview drawer to measure, and the dock controls are 28-32 px tall, below the 44 px target',
    );
    const short = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test("Axe reports no serious or critical violations with the preview drawer open; the digest's short visible form matches the full name available to assistive tech.", async ({
    page,
  }) => {
    await startFarm(page);
    await advanceReceipt(page);
    test.fail(
      true,
      'gap: there is no digest chip with a short visible form and a full accessible name, and no preview drawer to open for axe',
    );
    await expect(
      page.getByRole('button', { name: /full digest/i }),
    ).toBeVisible();
    await axeClean(page);
  });
});
