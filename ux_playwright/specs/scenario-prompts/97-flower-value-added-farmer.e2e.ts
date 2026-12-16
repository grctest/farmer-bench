import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower value-added farmer (bouquets, wreaths, dried stems) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Workshop desk with a Lines panel (each
 * line's id, capacity, condition), a Batch builder (input lot, product,
 * quantity, expected output), a Shelf-life board of finished lots, a Sales
 * counter, and a Lineage drawer per lot. Suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): bouquet, wreath and dried-flower lines exist
 * with capital, daily capacity, yield ratios and dated shelf life, the
 * Processing desk shows line capacity, batch aging clocks, a one-hop lot
 * inspector, a read-only sale panel, packing-line comparisons and the florist
 * bench, and Night applies the expiry haircut exactly once; but there is no
 * packaging control, no lineage drawer to the raw stem lot or field, no
 * shelf-life board, no outlet acceptance view and no flower-workshop
 * orientation.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional; bouquet, wreath and dried-stem lines exist with capital,
 * capacity, yield ratios and dated shelf life, but FL-01 leaves their economics
 * at estimate/low provenance, FL-03 carries no separate flower NAV line and
 * FL-04 prices florist sales from the grain elevator counterparty standing.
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
    // The guided batch wizard opens from the desk.
    await office.getByRole('button', { name: 'Guided batch' }).click();
    await expect(office.getByText('Processing batch').first()).toBeVisible();
    test.fail(
      true,
      'gap: the wizard caps the quantity at the lot and the remaining capacity, but no preview line states the input lot is consumed exactly once - the note says only that the engine settles yield, grade and value; Results FL-01 leaves the yield ratio and economics estimate/low',
    );
    await expect(office.getByText(/consumed once|input consumed/i).first()).toBeVisible();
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
      'gap: the batch aging clock publishes days to expiry per line, but no finished-lot row carries a shelf-life date, and no minting receipt exists; Results stage 6 verifies a dated graded shelf life and a one-time Night write-down',
    );
    await expect(office.getByText(/shelf[- ]life date|expires? (on|day)/i).first()).toBeVisible();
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
      'gap: there is no shelf-life board of finished lots and no packaging control - the guided form exposes only line and lot, and the packaged boolean is not projected on the wire; Results FL-02 makes the cooler energy a real fixed cost on this path',
    );
    await expect(
      office.getByRole('heading', { name: /Shelf-life board/i }),
    ).toBeVisible();
    await expect(office.getByText(/packag/i).first()).toBeVisible();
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
      'gap: Night applies the haircut once and notifies the inbox, but the board shows no per-lot spoilage notice with a loss amount, and no spoiled lot can be offered for sale to be refused; Results stage 6 verifies the one-time Night write-down and expiry notice',
    );
    await expect(office.getByText(/spoiled|spoilage/i).first()).toBeVisible();
    await expect(office.getByText(/loss/i).first()).toBeVisible();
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
      'gap: the read-only sale panel shows a register price and a lien gate but no outlet acceptance list, and no price field is shown as read-only with a rejection reason for a spoiled or untraceable lot; Results FL-04 (Medium) ties florist standing to the grain elevator counterparty',
    );
    await expect(office.getByText(/set by the market|engine-settled/i).first()).toBeVisible();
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
      'gap: the lot inspector stops one hop at the source lot - there is no drawer chain to the raw stem lot and the field, and get_lot_provenance is a Manual-only read tool; Results FL-03 shows the NAV side is likewise shared rather than per flower lot',
    );
    await expect(
      office.getByRole('heading', { name: /Lineage/i }),
    ).toBeVisible();
  });

  test('Line capacity, cost and condition are visible before a batch starts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    // A fresh farm has no line, so the card shows its honest empty state; the
    // line card publishes used/capacity, cost and condition once one exists.
    await expect(
      office.getByText(/No processing lines built|Line cards are awaiting/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no processing line exists yet on a fresh farm, so the capacity, cost and condition the line card publishes cannot be read before a batch; Results FL-05 (Low) shows grading throughput (300 kg/day) is far below florist channel capacity (2,400 bunches/day)',
    );
    await expect(office.getByText(/of \d+ kg today/i).first()).toBeVisible();
    await expect(office.getByText(/condition/i).first()).toBeVisible();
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
    await expect(
      office.getByRole('combobox', { name: /lot|line/i }),
    ).toBeVisible();
  });

  test('The batch preview shows input consumed once, expected output, cost, capacity and shelf life before it starts, and the receipt shows the finished lot and its expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided batch' }).click();
    await expect(office.getByText('Processing batch').first()).toBeVisible();
    test.fail(
      true,
      'gap: the wizard preview lists line capacity and warnings but no one-time input consumption, no expected output and no output shelf life, and the generic receipt has no shelf-life date line',
    );
    await expect(office.getByText(/expected output/i).first()).toBeVisible();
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
      'gap: no disabled line or outlet is rendered with its reason, and an unknown shelf life has no label - a lot without one simply omits it',
    );
    await expect(office.getByText(/shelf life not published/i).first()).toBeVisible();
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the batch dialog this criterion names has no axe-checked receipt stage',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText('Processing batch').first()).toBeVisible();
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
      'gap: the engine applies the 60% haircut once at Night, but no expired lot can be advanced from the desk, so the one-time haircut, the re-sale refusal and the single loss line cannot be exercised or shown; Results stage 6 verifies the write-down is cash-neutral and the graded sale gate blocks expired lots',
    );
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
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
    ).toBeVisible();
  });
});
