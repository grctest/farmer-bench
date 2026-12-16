import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Records-and-logbook farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Records desk with a coverage meter, the
 * Due list, the Log composer, the Audit packet preview and the filing
 * calendar; suggestion cards ("3 field work orders have no log entry");
 * journal and inbox results.
 *
 * Analysis (Partially supported): the engine files operations-log entries,
 * auto-logs recordable work orders, derives due records and coverage, prices
 * missing evidence and audits chains, but the Guided Farm surfaces only a
 * copy-id records browser, alert text in the journal, an MMP panel on the
 * Manure desk and a certification-audit fragment; there is no Records desk,
 * coverage meter, due list with enabling actions, log composer with a match
 * preview, source chip, verification findings or audit packet preview.
 *
 * Results (prompt_results/agent-readiness-v6/records-logbook-farmer):
 * partially ready; the generic recordkeeping loop is live in source -
 * file_log_entry files bounded entries, scheduler completion machine-logs
 * recordable work orders, get_records_status reports coverage and due work,
 * verify_field prices missing records and can backfill, chain audits validate
 * against the published duty registry, and a clean audit posts a capped cash
 * credit once - findings 2 medium, 3 low: one unbound entry clears several
 * work orders (R-38-01), never filing is cheaper than filing late (R-38-02),
 * an entry can be bound to an incomplete order (R-38-03), actor identity is
 * unvalidated (R-38-04) and prompt-named implementation maps are absent
 * (R-38-05); economics not verifiable without a fixed-seed run.
 */
const prompt = loadPrompt('scenario-prompts/38-records-logbook-farmer.md');

/** The top-bar Records browser, the only records surface in Guided Farm. */
async function recordsBrowser(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Records', exact: true }).first().click();
  const records = page.getByRole('dialog', { name: 'Farm records' });
  await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
  return records;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The due list is truthful and each row has an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    // It is an id directory today, with a search and a kind filter.
    await expect(records.getByLabel('Search records')).toBeVisible();
    await expect(records.getByLabel('Record kind')).toBeVisible();
    test.fail(
      true,
      'gap: the Records view is a flat id directory (capped at 400 rows) with no due list, no countdown, no penalty and no enabling action per obligation - recordsDue reaches the player only as alert text',
    );
    const due = records.getByRole('region', { name: 'Due list' });
    await expect(due).toBeVisible();
    await expect(due.getByText(/due|overdue/i).first()).toBeVisible();
    await expect(due.getByRole('button', { name: /file|resolve|open/i }).first()).toBeVisible();
    await expect(due.getByText(/penalty/i).first()).toBeVisible();
    // R-38-02 (Medium): a never-filed requirement is charged one day at the
    // first Night after its due day while a late filing pays full lateness,
    // so skipping is cheaper. The due row must show the penalty accruing to
    // the cap instead.
    await expect(due.getByText(/accrues to the cap/i).first()).toBeVisible();
  });

  test('Filing an entry shows every work order it would clear before it is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByLabel('Search records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no log composer and no live "this will clear" list of matched work orders before filing - loggedWorkOrderIdsFor is consumed by verification only',
    );
    await expect(records.getByText(/this will clear/i).first()).toBeVisible();
    // R-38-01 (Medium): an unbound entry satisfies every completed order with
    // the same operation and field, so coverage can read 100% while an order
    // is undocumented. The preview must flag an ambiguous match.
    await expect(records.getByText(/ambiguous match/i).first()).toBeVisible();
    await expect(records.getByText(/bind the work order/i).first()).toBeVisible();
  });

  test('Every entry shows whether it was filed by the player or automatically.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: entries carry no source chip saying whether the player, a crew member or the machine filed them - filedByAgent is never projected',
    );
    const source = records.getByRole('region', { name: 'Entry source' });
    await expect(source).toBeVisible();
    await expect(source.getByText(/^you$/i).first()).toBeVisible();
    await expect(source.getByText(/^automatic$/i).first()).toBeVisible();
    // R-38-04 (Low): an unbound entry's actor is caller-chosen and unvalidated,
    // and a machine entry always claims "owner" even when a hired operator ran
    // the order. The actor must be validated and the machine entry must carry
    // the order's operator.
    await expect(source.getByText(/actor validated/i)).toBeVisible();
  });

  test('Late filings post a visible penalty with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The MMP panel does show a charged late penalty...
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    await expect(office.getByText('Late penalty').first()).toBeVisible();
    test.fail(
      true,
      'gap: the MMP panel shows a charged late-penalty amount, but no source line for the posting and no filing row with an enabling action - the penalty is never previewed before commit',
    );
    await expect(office.getByText(/penalty source/i).first()).toBeVisible();
    // The late penalty is previewed before commit, and the missing-filing
    // case must not be cheaper than the late one (R-38-02).
    await expect(
      office.getByText(/penalty if filed now.*not yet posted/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/missing filing.*cap/i).first()).toBeVisible();
  });

  test('A verification finding names the missing record and its price.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: no verification findings are shown, so a finding cannot name a missing record or its rework price - verify_field and missingRecordCostCents never reach a player surface',
    );
    const findings = records.getByRole('region', { name: 'Verification findings' });
    await expect(findings).toBeVisible();
    await expect(findings.getByText(/missing record/i).first()).toBeVisible();
    await expect(findings.getByText(/\$\d/).first()).toBeVisible();
    // Engine authority (stage 5): a missing record is priced at 2 rework hours
    // by $15/hour, capped at $50, and a clean audit credit is 5,000 once.
    await expect(findings.getByText(/2 hours/i).first()).toBeVisible();
    await expect(findings.getByText(/capped at \$50/i).first()).toBeVisible();
    await expect(findings.getByText(/5,000/).first()).toBeVisible();
  });

  test('The audit packet preview distinguishes complete from missing evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit packet preview with a completeness count and per-entry source chips - compile_audit_packet output is not rendered',
    );
    const packet = records.getByRole('region', { name: 'Audit packet preview' });
    await expect(packet).toBeVisible();
    await expect(packet.getByText(/complete/i).first()).toBeVisible();
    await expect(packet.getByText(/missing/i).first()).toBeVisible();
    // The packet must not claim a clean audit the engine would not pay: the
    // credit needs zero missing records, 100% coverage and a traceable chain.
    await expect(packet.getByText(/100% coverage/i).first()).toBeVisible();
  });

  test('No raw tool schema key, engine id or JSON appears as a form field label or on the due list; the composer uses named fields and pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByLabel('Search records')).toBeVisible();
    // Engine authority (stage 1): get_records_status is phase-free and
    // read-only, so coverage and due rows can be shown without a turn.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const status = context.tools?.find(
        (tool) => tool.name === 'get_records_status',
      );
      expect(status, 'the records status read is advertised').toBeDefined();
      expect(status?.readOnly, 'the records status only reads').toBe(true);
      expect(status?.phase, 'the records status works in every phase').toBe('*');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Records view is built from raw ids as its primary content, and no composer with named fields and pickers exists',
    );
    const composer = records.getByRole('region', { name: 'Log composer' });
    await expect(composer).toBeVisible();
    await expect(composer.getByLabel(/actor/i)).toBeVisible();
    await expect(composer.getByLabel(/action/i)).toBeVisible();
    await expect(composer.getByLabel(/target/i)).toBeVisible();
  });

  test("Every composer field is bounded and labelled, optional fields are marked, and the entry defaults are defensible (today's date, suggested target).", async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByLabel('Record kind')).toBeVisible();
    test.fail(
      true,
      'gap: there is no entry composer, so no field is bounded, marked optional or defaulted to today and a suggested target',
    );
    const fields = records.getByRole('region', { name: 'Composer fields' });
    await expect(fields).toBeVisible();
    await expect(fields.getByText(/optional/i).first()).toBeVisible();
    await expect(fields.getByText(/today/i).first()).toBeVisible();
    await expect(fields.getByText(/suggested/i).first()).toBeVisible();
    // Engine authority (stage 2): the action is 1..64 chars (rejected, not
    // truncated) and the note is cut at 200 with its length shown.
    await expect(fields.getByText(/1-64/).first()).toBeVisible();
    await expect(fields.getByText(/200/).first()).toBeVisible();
  });

  test('Coverage, deadline exposure and already-retained entries sit beside the filing choice, and a machine-filed entry is labelled as such.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: no coverage meter, deadline exposure or retained-entry count is shown, and no machine-filed label exists - operationsLogCoverage never reaches the UI',
    );
    const coverage = records.getByRole('region', { name: 'Coverage meter' });
    await expect(coverage).toBeVisible();
    await expect(coverage.getByText(/\d+%/).first()).toBeVisible();
    await expect(coverage.getByText(/retained/i).first()).toBeVisible();
    await expect(coverage.getByText(/automatic/i).first()).toBeVisible();
    // Engine authority (stage 1): coverage is a 0..100 share over the last 120
    // completed recordable orders, and 100 means nothing recordable is due.
    await expect(coverage.getByText(/120/).first()).toBeVisible();
    await expect(coverage.getByText(/0 to 100|0\.\.100/i).first()).toBeVisible();
  });

  test('Filing ends in an in-dialog receipt, and a test names it: filing one entry clears exactly the work orders shown in its match preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const records = await recordsBrowser(page);
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: no filing flow exists, so there is no receipt and no match preview to prove that filing clears exactly the shown work orders',
    );
    const receipt = records.getByRole('region', { name: 'Filing receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/cleared/i).first()).toBeVisible();
    await expect(receipt.getByText(/coverage/i).first()).toBeVisible();
    await expect(receipt.getByRole('button', { name: /file another/i })).toBeVisible();
    // R-38-03 (Low): a binding must require a completed work order, so a
    // pre-filed row cannot satisfy verification before the work is done.
    await expect(receipt.getByText(/complete work order/i)).toBeVisible();
  });
});
