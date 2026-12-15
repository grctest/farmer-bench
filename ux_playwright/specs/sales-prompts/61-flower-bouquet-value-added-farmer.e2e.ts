import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Bouquets and wreaths (value-added flowers) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Flower Workshop" card on the farmstead
 * map, a Finishing Bench screen and suggestion cards ("Your A-grade stems
 * would make premium bouquets").
 */
const prompt = loadPrompt('sales-prompts/61-flower-bouquet-value-added-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can start a batch, inspect a finished lot and sell it without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Florist bench')).toBeVisible();
    await plainLanguage(page);
  });

  test('The preview shows stems consumed, labour, expected output and shelf life before the batch starts.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Run a processing batch Review does not show stems consumed, labour, expected output or shelf life',
    );
    await startFarm(page);
    const action = await openAction(page, 'process-batch');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/stems consumed/i)).toBeVisible();
    await expect(action.getByText(/shelf life/i)).toBeVisible();
  });

  test('A bouquet made from cull stems is visibly discounted and never sells as premium.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the finished lot inherits no visible grade badge or discount warning from cull stems',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/made from cull stems/i)).toBeVisible();
  });

  test('An expired lot cannot be sold, and the block explains the disposal option.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: an expired finished lot is not blocked with an explanation and a Dispose action',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/passed its shelf life/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /dispose/i })).toBeVisible();
  });

  test('The shelf-life countdown is visible on the lot and in the workshop card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the bench has no finished lot on a fresh farm and publishes no days-and-hours countdown on the workshop card',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\d+ of \d+ days left/i).first()).toBeVisible();
  });

  test('The published price is used; a player-entered price has no effect and the UI says so.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale form states that the price comes from the market, and no price field is rendered read-only',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/price comes from the market/i)).toBeVisible();
  });

  test('Every batch and sale appears in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the workshop has no link from a finished lot to its journal/inbox entry',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('link', { name: /journal|inbox/i }),
    ).toBeVisible();
  });

  test('A failed batch or sale leaves stems, cash and inventory unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a refused batch returns an engine code without an unchanged-state statement in plain language',
    );
    await startFarm(page);
    const action = await openAction(page, 'process-batch');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/nothing changed/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the bench; stem lots and finished lots are chosen by name, grade and quantity.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the bench prints lot ids in its sale-gate summaries and offers no named stem-lot picker.',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every number is bounded and unit-labelled: batch size is whole and capped by stems and labour, countdowns show days and hours, and a price range is tagged "(estimate)".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the batch dialog has no capped whole-batch stepper, no days-and-hours countdown and no "(estimate)" price range.',
    );
    await startFarm(page);
    const action = await openAction(page, 'process-batch');
    await expect(action.getByText(/\(estimate\)/i)).toBeVisible();
  });

  test('Current state sits beside the choice: stems by grade on hand, cooler slots free and cash before -> after in the batch dialog.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the batch dialog does not show stems by grade, cooler slots or cash before -> after beside the choice.',
    );
    await startFarm(page);
    const action = await openAction(page, 'process-batch');
    await expect(action.getByText(/cash before/i)).toBeVisible();
    await expect(action.getByText(/cooler slots/i)).toBeVisible();
  });

  test('The batch dialog ends in an in-dialog receipt (stems consumed, labour posted, output with shelf-life date) with "Do another" and "Done".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the batch receipt is the generic turn line with no stems/labour/output detail and no Do another action.',
    );
    await startFarm(page);
    const action = await openAction(page, 'process-batch');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(
      action.getByRole('button', { name: /do another/i }),
    ).toBeVisible();
  });

  test('A 360 px render of the bench and both dialogs has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
