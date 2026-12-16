import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Cut-flower farmer (annual repeat-cut bunch enterprise) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower desk with a Stand card (crop, bloom
 * stage, cuts taken, days to the next window), a Cut panel, a Grading & cooler
 * panel, a Florist channel panel with standing and open orders, suggestion
 * cards, journal and inbox.
 *
 * Analysis (Partially supported): the engine already runs repeat-cut windows,
 * cut counters, vase-life decay, a cooler gate, state-derived florist grades
 * and a flower-enterprise budget, and the processing desk renders a real
 * Florist bench; but there is no Flower desk, no stand card with bloom stage or
 * window dates, no cut panel that says the stand stays open, no florist channel
 * panel, and the sale action is two bare fields that can silently cull the
 * leftover bunches.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional; the flower loop runs end to end in source, but FL-01 leaves yield,
 * price and channel capacity at estimate/low provenance, FL-02 makes the cooler
 * a mandatory 900 c/day fixed cost at the first cut, and FL-04 prices florist
 * sales from the grain elevator's counterparty standing.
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
      'gap: there is no Flower desk and no stand card - the one cuts line on the field stand card cannot show bloom stage (explicitly not published) or a window date; Results stage 3 confirms the GDD stage and flowering fraction are live in the engine, and stage 2 confirms the cutting state persists a window list',
    );
    await expect(office.getByRole('heading', { name: /Stand card/i })).toBeVisible();
    await expect(office.getByText(/next (cut )?window/i).first()).toBeVisible();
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
      'gap: the cut is a generic harvest - no preview says "the stand stays open" and no cut number is shown (the whole-field lot has no cut suffix); Results stage 5 verifies a non-final cut resets the stand for regrowth and increments cutsThisYear',
    );
    await expect(office.getByText(/stand remains open/i).first()).toBeVisible();
    await expect(office.getByText(/cut \d+ of \d+/i).first()).toBeVisible();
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
      'gap: the engine mints bunches, not stems - FLOWER_STEMS_PER_BUNCH exists only for mass conversion, so no honest stems-to-bunches conversion can be shown and no cut surface labels the unit; Results stage 4/6 verify the sale unit is bunch and processing preserves the native bunch unit',
    );
    await expect(
      office.getByText(/\d+ stems\s*(->|→|to)\s*\d+ bunches/i).first(),
    ).toBeVisible();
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
      'gap: a cut does mint a lot and post per-cut labour in the engine, but the lot carries no cut number and no desk surface shows the per-cut labour charge; Results stage 4 verifies the FL-<order.id> lot and the once-per-year-cut labour posting',
    );
    await expect(office.getByText(/labour charge|labour cost/i).first()).toBeVisible();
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
      'gap: no graded bunch row publishes days of shelf life left and no spoilage notice is written once per lot - the desk only shows held/withdrawal counts; Results stage 6 verifies a seven-day graded shelf life and one-time Night write-down with an expiry notice',
    );
    await expect(office.getByText(/days? (of )?shelf life/i).first()).toBeVisible();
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
      'gap: no florist sale ticket exists - the settle_florist_demand form has only crop and quantity, with no grade, standing or settled-price line; Results stage 7 verifies florist_direct pays an 18% standing-adjusted premium for florist_a/b/c bunches, capacity is a daily counter, and caller prices are ignored',
    );
    await expect(
      office.getByText(/engine-settled|set by the market|settled by the engine/i).first(),
    ).toBeVisible();
  });

  test('Each stage (orientation, establishment, bloom, first cut, repeat cuts, grading, sale) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Processing' });
    // The Florist bench lives inside Processing...
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: flower surfaces are scattered between Processing, Money and one line on the stand card - there is no stand, bloom, cut or repeat-cut surface with its enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Florist channel/i }),
    ).toBeVisible();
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
      office.getByRole('combobox', { name: /stand|lot|buyer/i }),
    ).toBeVisible();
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
      'gap: no cut or sale dialog exists, so there is no pre-commit deal block (stems, grade band, cost, cooler space, estimate-labelled price) and no receipt with Do another; Results FL-01 marks the catalog price and capacity estimates as low-confidence',
    );
    await expect(
      office.getByRole('button', { name: /Do another|Cut another|Sell another/i }),
    ).toBeVisible();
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
      'gap: no buyer or cooler-slot list exists on the desk, and an ungraded lot has no "not graded yet" label - it would read as zero; Results stage 6 verifies the cooler gates refuse with COOLING_REQUIRED and COOLER_FULL, and FL-06 (Low) shows a non-flower line can still accept a bunch lot',
    );
    await expect(office.getByText(/not graded yet/i).first()).toBeVisible();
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
    ).toBeVisible();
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
      'gap: the engine increments the cut counter and keeps the stand open, but no surface shows the cut number, and a whole-field lot cannot be told apart from the previous cut; Results stage 5 verifies the engine behaviour, so only the readout is missing',
    );
    await expect(office.getByText(/cut 2/i).first()).toBeVisible();
  });
});
