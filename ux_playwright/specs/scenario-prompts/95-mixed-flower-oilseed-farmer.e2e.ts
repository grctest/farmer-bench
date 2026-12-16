import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Mixed flower + oilseed sunflower farmer (bunches and pounds) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Farm desk with a Two-block board (flower
 * block and sunflower block as separate cards with unit badges), a Rotation
 * strip, a Shared crew panel, an Inventory split view, and a Channel router
 * that shows which lots each buyer accepts. Suggestion cards, journal and
 * inbox.
 *
 * Analysis (Partially supported): the engine cleanly separates the ornamental
 * sunflower_flowers from the oilseed sunflower with different units, channels
 * and a bushel-only refusal, rotation history exists, and a sale wizard names
 * the flower family; but the dashboard has no two-block board with unit badges,
 * no channel router that shows which enterprise each buyer accepts, no
 * inventory split and no two-column profit split, so the separation is
 * enforced in the engine and invisible in the interface.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional; the ornamental and oilseed enterprises are separate engine ids
 * with separate units and channels, but FL-01 leaves flower economics at
 * estimate/low provenance, FL-03 has no separate flower NAV line, and FL-04
 * prices florist sales from the grain elevator counterparty's standing.
 */
const prompt = loadPrompt('scenario-prompts/95-mixed-flower-oilseed-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Each block's card shows its enterprise, unit and lot prefix distinctly, without relying on color.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Two-block board - no per-block card with an enterprise name, a unit badge and a lot identity that survive without colour; Results stage 7 verifies the flower sale unit is bunch while the oilseed channels take sunflower in lb',
    );
    await expect(
      office.getByRole('heading', { name: /Two-block board/i }),
    ).toBeVisible();
  });

  test("A lot's unit is shown on every quantity, and a mismatched channel is disabled with a reason.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: channel rows show id and label only - no unit and no enterprise - so a mismatched lot is not disabled with a reason in the picker; Results stage 7 verifies florist_direct is crop-scoped to florist_a/b/c bunches and the elevator/crush take sunflower lb',
    );
    await expect(
      office.getByRole('heading', { name: /Channel router/i }),
    ).toBeVisible();
  });

  test('No bushel fallback can convert a bunch lot; a missing unit shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine refuses a flower lot at a bushel-only outlet, but the UI never shows the unit on the row nor a "unit not published" state - the refusal is post-hoc; Results stage 6/7 confirm bunches stay whole through grading and the sale gate blocks expired graded lots',
    );
    await expect(office.getByText(/unit not published/i).first()).toBeVisible();
  });

  test('Rotation history includes both blocks and shows a verdict for a tight sunflower sequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Rotation history and its hint already exist at field level.
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: rotation is field-level, not block-level - the tight sunflower sequence warning is not tied to a block card and no verdict chip pairs the two enterprises; Results stage 7 shows the two enterprises share history through the same field series',
    );
    await expect(
      office.getByRole('heading', { name: /Rotation strip/i }),
    ).toBeVisible();
  });

  test('A shared crew member shows one binding at a time and a wait estimate when contended.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The workforce panel lists each worker with role and skill...
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: crew assignment is not shown per block - no worker row reads one binding at a time and no wait estimate appears when a flower cut queues behind a sunflower harvest',
    );
    await expect(office.getByText(/busy on/i).first()).toBeVisible();
    await expect(office.getByText(/wait/i).first()).toBeVisible();
  });

  test('The profit split shows each enterprise separately and a total that reconciles.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Planned acreage by enterprise and the flower budget exist...
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no two-column cash/receivable/inventory/NAV split exists - the Money desk shows farm-wide figures plus planned acreage and a flower budget, with no reconciling total; Results FL-03 says flower value rides the shared inventory and growing-crop buckets rather than a separate NAV line',
    );
    await expect(
      office.getByRole('heading', { name: /Profit split/i }),
    ).toBeVisible();
  });

  test('Each stage (orientation, IDs, rotation, shared labor, units, channels, profit) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: none of the named surfaces (Two-block board, Rotation strip, Shared crew panel, Inventory split, Channel router, Profit split) exists with an enabling action; Results stage 1-8 show both enterprises are operable in the engine',
    );
    await expect(
      office.getByRole('heading', { name: /Inventory split/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Two-block board, Inventory split or Channel router; lots are picked by prefix and crop, buyers by enterprise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: market and inventory records are shown by raw ids in monospace, and no lot picker by product and unit or buyer picker by enterprise exists; Results stage 7 picks channels by crop, grade and unit in the engine',
    );
    await expect(
      office.getByRole('combobox', { name: /lot|buyer/i }),
    ).toBeVisible();
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the Two-block board this criterion names does not exist',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('heading', { name: /Two-block board/i }),
    ).toBeVisible();
  });

  test('A test names the separation rule: a sunflower lot can never settle through the florist channel and a flower lot can never settle by weight.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine separates the two, but no bunch lot or florist channel is reachable from the Guided Farm, so the cross-enterprise refusal cannot be exercised and no surface states the rule; Results stage 7 verifies florist_direct accepts only flower bunches and sunflower sells by weight through its own channels',
    );
    await expect(
      office.getByText(/sunflower lot.*florist|florist.*sunflower lot/i).first(),
    ).toBeVisible();
  });

  test('Each action preview names the enterprise, unit, channel and price, and the receipt repeats them with the lot prefix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the generic preview names the action and its estimates but never the enterprise, unit, channel and price together, and the receipt carries no lot prefix; Results FL-01 keeps the price an estimate/low-confidence figure',
    );
    await expect(office.getByText(/Do another on this block/i).first()).toBeVisible();
  });

  test('A mismatched channel is disabled with a visible reason, and a lot with no published unit shows an unavailable state, not a bushel fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no channel row is tied to a lot, so a mismatched channel is never shown disabled with a reason, and no unpublished unit is labelled; Results stage 7 shows the engine refuses a wrong unit/grade with a rejection code',
    );
    await expect(
      office.getByText(/takes sunflower lb only|flower bunches only/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/unit not published/i).first()).toBeVisible();
  });
});
