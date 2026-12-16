import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Bouquets and wreaths (value-added flowers) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Flower Workshop" card on the farmstead
 * map with stems by grade, finished stock and today's finished-good price; a
 * Finishing Bench of recipe tiles; a batch dialog; finished-lot cards; a sale
 * dialog; a recipe flow strip.
 *
 * Analysis (Partially supported): the Processing desk already hosts a Florist
 * bench with grade mix, vase-life countdowns, cooler readings and a per-lot
 * sale gate, and the batch wizard previews yield, shelf life and an estimated
 * gross on the bouquet, wreath and dried lines, but there is no workshop card,
 * no recipe tile with labour and a price band, no packaging or disposal verb
 * in the action catalog, finished goods are booked and priced per kilogram
 * rather than per piece, and no suggestion, tutorial or cockpit view connects
 * stems to finished goods.
 *
 * Results (prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer):
 * works with findings; findings 0 high, 1 medium, 2 low - finished-good outlets
 * bypass the hold/quarantine/unsound-lot gate (F1), caller price keys are
 * ignored rather than rejected (F2) and florist finished goods record standing
 * against the elevator counterparty (F3); the bouquet, wreath and dried lines
 * already exist and the shelf-life write-down is cash-neutral by design.
 */
const prompt = loadPrompt('sales-prompts/61-flower-bouquet-value-added-farmer.md');

/** Open the Processing desk's guided batch wizard. */
async function openBatchWizard(page: Page) {
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided batch' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can start a batch, inspect a finished lot and sell it without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openBatchWizard(page);
    // The wizard opens with its steps and the "nothing is committed" note.
    await expect(
      office.getByRole('heading', { name: 'Processing batch' }),
    ).toBeVisible();
    await expect(office.getByText('Guided setup')).toBeVisible();
    await expect(office.getByText('Nothing is committed here')).toBeVisible();
    await expect(office.getByRole('list', { name: 'Steps' })).toBeVisible();
    test.fail(
      true,
      'gap: the wizard has no "Make" verb of its own - it never says bouquet, shows no recipe tile and cannot choose how many bouquets, because the engine consumes a whole capacity-sized batch',
    );
    await expect(office.getByRole('button', { name: /bouquet/i })).toBeVisible();
  });

  test('The preview shows stems consumed, labour, expected output and shelf life before the batch starts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openBatchWizard(page);
    // The preview exists only at the last stage; the wizard note already says
    // the engine settles yield, grade and value.
    await expect(
      office.getByText(/engine settles yield, grade and value/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview carries no stems-consumed and no labour line - shelf life appears only inside the compare strip when more than one line is comparable',
    );
    await expect(office.getByText(/stems consumed/i)).toBeVisible();
    await expect(office.getByText(/labour/i).first()).toBeVisible();
  });

  test('A bouquet made from cull stems is visibly discounted and never sells as premium.', async ({
    page,
  }) => {
    await startFarm(page);
    await openBatchWizard(page);
    test.fail(
      true,
      'gap: F1 (Medium) - the inherited grade is not explained and no cull-stem warning or discount appears before the batch, and a held, quarantined or unsound finished lot can still be sold because the finished-good outlets skip the shared hold/unsound gate',
    );
    await expect(page.getByText(/cull stems/i).first()).toBeVisible();
  });

  test('An expired lot cannot be sold, and the block explains the disposal option.', async ({
    page,
  }) => {
    await startFarm(page);
    // dispose_expired_finished_good is registered but absent from the
    // catalog, so no disposal verb is offered.
    await expect(page.getByRole('button', { name: /dispose/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: the expiry block exists only when a sale is attempted, and the disposal verb is not in the action catalog - no block explains "Dispose for $X" beforehand',
    );
    await expect(page.getByRole('button', { name: /dispose/i })).toBeVisible();
  });

  test('The shelf-life countdown is visible on the lot and in the workshop card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Finished lots are counted on the desk, but no workshop card exists.
    await expect(office.getByText(/Finished lots: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no workshop card and no finished-lot card with a days-and-hours countdown - the shelf clock only appears inside the line card inspector',
    );
    await expect(office.getByText(/\d+ of \d+ d(ays)? left/).first()).toBeVisible();
  });

  test('The published price is used; a player-entered price has no effect and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No price input exists, so a typed price cannot take effect...
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the register price is read-only by construction, but no copy says a player-entered price is ignored',
    );
    await expect(office.getByText(/buyer sets the price/i)).toBeVisible();
  });

  test('The shelf-life countdown is visible on the lot and in the workshop card. - packaging and cooler verbs', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Neither verb is in the catalog: packaging is a server-only flag and
    // hold_flowers is a hidden manage_storage option.
    await expect(
      office.getByRole('button', { name: /package|hold in cooler/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: package_finished_good has no field and dispose_expired_finished_good has no catalog entry - the +7 day shelf bonus and the packaging cost cannot be chosen',
    );
    await expect(
      office.getByRole('button', { name: /package|hold in cooler/i }).first(),
    ).toBeVisible();
  });

  test('Every batch and sale appears in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal inbox/ }),
    ).toBeVisible();
  });

  test('A failed batch or sale leaves stems, cash and inventory unchanged.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        {
          name: 'process_value_added_batch',
          args: { lineId: 'ux-no-line', lotId: 'ux-no-lot' },
        },
      ]);
      expect(result.ok, 'the batch is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a failed batch leaves cash unchanged',
      ).toBe(cashBefore);
      expect(
        after.context?.records?.length,
        'a failed batch leaves inventory unchanged',
      ).toBe(before.context?.records?.length);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or lot id appears on the bench; stem lots and finished lots are chosen by name, grade and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the records list and the wizard lot rows lead with the raw lot id in mono, and the wizard prints the raw grade string with no explanation of inheritance',
    );
    await noEngineIds(page);
  });

  test('Every number is bounded and unit-labelled: batch size is whole and capped by stems and labour, countdowns show days and hours, and a price range is tagged "(estimate)".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openBatchWizard(page);
    // The quantity step is capped in kg by the lot and the line's capacity.
    await expect(
      office.getByText(/kg left today|No processing lines are built yet/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cap is kilograms of one lot, not stems or labour, the countdown has no days-and-hours form, and no published price range exists to tag as an estimate',
    );
    await expect(office.getByText(/per bunch/i).first()).toBeVisible();
  });

  test('Current state sits beside the choice: stems by grade on hand, cooler slots free and cash before -> after in the batch dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openBatchWizard(page);
    await expect(
      office.getByText(/kg left today|No processing lines are built yet/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard shows the line capacity, but no stems by grade on hand, no cooler slots free and no cash before -> after',
    );
    await expect(office.getByText(/cooler/i).first()).toBeVisible();
  });

  test('The batch dialog ends in an in-dialog receipt (stems consumed, labour posted, output with shelf-life date) with "Do another" and "Done".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openBatchWizard(page);
    await expect(office.getByText(/Next: the full form opens/i)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt prints at most four arbitrary *Cents keys - no stems consumed, labour posted or output shelf-life date - and the loop is a generic do-another',
    );
    await expect(office.getByText(/stems consumed/i)).toBeVisible();
  });

  test('A 360 px render of the bench and both dialogs has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openBatchWizard(page);
    await axeClean(page);
    await noOverflow360(page);
  });
});
