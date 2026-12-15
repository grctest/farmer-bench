import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Flower value-added farmer (bouquets, wreaths, dried stems) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Workshop desk with a **Lines panel** (each
 * line's id, capacity, condition), a **Batch builder** (input lot, product,
 * quantity, expected output), a **Shelf-life board** of finished lots, a
 * **Sales counter**, and a **Lineage drawer** per lot. Suggestion cards,
 * journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/97-flower-value-added-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A raw lot is consumed exactly once by a batch, and the preview says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no batch builder exists whose preview states the one-time input consumption; batches are started from a generic action form',
    );
    await expect(office.getByText(/consumed once|input consumed/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('A finished lot is minted with a unique id, a positive quantity and a shelf-life date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: the finished-lot row publishes a lot id and quantity but no shelf-life date, and no minting receipt exists',
    );
    await expect(office.getByText(/shelf[- ]life date|expires? (on|day)/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('Every finished lot shows days remaining and an expiry date, and packaging changes its state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no shelf-life board shows days remaining with an expiry date per finished lot, and packaging is not a state change on the lot',
    );
    await expect(
      office.getByRole('heading', { name: /Shelf-life board/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Spoilage happens once per lot with a notice and a loss line, and a spoiled lot cannot be re-sold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no spoilage notice or loss line is published per expired lot, and no spoiled lot can be offered for sale to be refused',
    );
    await expect(office.getByText(/spoiled|spoilage/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Sale outlets reject spoiled or untraceable goods with a reason and never accept a typed price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no outlet list exists that rejects a spoiled or untraceable lot with a reason, and no price field is shown as read-only',
    );
    await expect(office.getByText(/set by the market|engine-settled/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('The lineage drawer reaches a raw stem lot from any finished lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no lineage drawer exists linking a finished lot back through its batch to a raw stem lot',
    );
    await expect(
      office.getByRole('heading', { name: /Lineage/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Line capacity, cost and condition are visible before a batch starts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no line card publishes capacity, cost and condition together before a batch; there is no batch start control on the desk',
    );
    await expect(office.getByText(/condition/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Each stage (orientation, raw supply, lines, batching, shelf life, sales, lineage) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: only the generic Processing desk exists - no batch builder, shelf-life board, sales counter or lineage drawer with an enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Sales counter/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No raw tool name, JSON or id appears on the Lines panel, batch builder or Sales counter; lots and lines are picked from named rows.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: line and lot rows lead with raw ids in monospace and there is no named-row picker for lots or lines',
    );
    await expect(office.getByText(/named rows/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The batch preview shows input consumed once, expected output, cost, capacity and shelf life before it starts, and the receipt shows the finished lot and its expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no batch preview exists with input consumed once, expected output, cost, capacity and shelf life, and no receipt shows the finished lot with its expiry',
    );
    await expect(office.getByText(/expected output/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A disabled line or outlet carries its reason in visible text, and an unknown shelf life is labelled, not shown as fresh.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no disabled line or outlet is rendered with its reason, and an unknown shelf life has no label - lots without a shelf life simply omit it',
    );
    await expect(office.getByText(/shelf life not published/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the batch dialog this criterion names does not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });

  test('A test names the spoilage rule: an expired lot is haircut once, is never re-sold, and leaves one loss line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: no expired lot can be advanced a night, so the one-time haircut, the re-sale refusal and the single loss line cannot be exercised',
    );
    await expect(office.getByText(/haircut/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});
