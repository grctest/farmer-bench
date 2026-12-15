import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Cut-flower farmer (annual repeat-cut bunch enterprise) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower desk with a **Stand card** (crop,
 * bloom stage, cuts taken, days to the next window), a **Cut** panel, a
 * **Grading & cooler** panel, a **Florist channel** panel with standing and
 * open orders, suggestion cards, journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/92-flower-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The stand card shows the bloom stage and the next cut window before the first cut.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Stand card anywhere in the Guided Farm - the Processing desk lists lots and lines but no bloom stage, cut count or next cut window',
    );
    await expect(
      office.getByRole('heading', { name: /Stand card/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A cut preview states that the stand remains open and which cut number this is.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cut action or cut preview exists, so neither "the stand remains open" nor a cut number is ever stated',
    );
    await expect(
      office.getByText(/stand remains open/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Stems and bunches are always labeled with their unit, and the conversion is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Processing desk prints lot quantities with a raw unit token and never shows the stems-to-bunches conversion',
    );
    await expect(
      office.getByText(/stems\s*(->|→|to)\s*\d+ bunches|\d+ stems\s*(->|→|to)\s*\d+ bunches/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Each cut mints a lot with provenance and its own labour charge.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cut action exists, so no lot is minted per cut with provenance and a per-cut labour charge',
    );
    await expect(office.getByText(/labour charge|labour cost/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Graded bunches show days of shelf life remaining, and spoilage happens once with a notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no graded bunch row publishes days of shelf life left, and no spoilage notice is written once per lot - the desk only shows held/withdrawal counts',
    );
    await expect(office.getByText(/days? (of )?shelf life/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A sale ticket shows grade, quantity, buyer standing and the engine-settled price; a typed price never settles.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no florist sale ticket exists - the desk shows no grade, buyer standing or engine-settled price, and nothing states that a typed price is ignored',
    );
    await expect(
      office.getByText(/engine-settled|set by the market|settled by the engine/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Each stage (orientation, establishment, bloom, first cut, repeat cuts, grading, sale) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: only the generic Processing desk exists - there is no stand, bloom, cut, repeat-cut or florist channel surface with its enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Florist channel/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No raw tool name, JSON or lot id appears on the Stand card, Cut panel or florist ticket; stands, lots and buyers are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Processing records list leads with raw lot ids in monospace, and no stand, lot or buyer picker exists',
    );
    await expect(
      office.getByText(/picked from|named list/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('The cut and sale dialogs show the deal before commitment (expected stems, grade band, cost, cooler space, price band labelled as an estimate) and end in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cut or sale dialog exists, so there is no pre-commit deal block (stems, grade band, cost, cooler space, estimate-labelled price) and no receipt with Do another',
    );
    await expect(
      office.getByRole('button', { name: /Do another/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A disabled buyer or cooler slot carries its reason in visible text, and a missing grade is labelled, not shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no buyer or cooler-slot list exists on the desk, and an ungraded lot has no "not graded yet" label',
    );
    await expect(office.getByText(/not graded yet/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The Cut and Sale dialogs are keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: neither a Cut nor a Sale dialog exists, so their keyboard path, axe result and 360 px behaviour cannot be verified',
    );
    await expect(
      office.getByRole('dialog', { name: /Cut|Sale/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A test names the repeat-cut behaviour: a second cut keeps the stand open, increments the cut number and mints a new lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no repeat-cut flow exists - there is no stand, no cut number and no second lot minted from the same stand',
    );
    await expect(office.getByText(/cut 2/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});
