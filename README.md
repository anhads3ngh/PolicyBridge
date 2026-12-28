# PolicyBridge

[Open the interactive review](https://anhads3ngh.github.io/PolicyBridge/)

A small migration exercise for a managing general agent (MGA). Before retiring a spreadsheet, an analyst needs to identify which commission results changed and which records cannot be compared. All figures and rules are fictional. Use synthetic data only.

### Try the sample

1. Filter to **Variance**. AB-1042 shows $24,500 × 12.5% = $3,062.50 against a reported $3,000. AB-1047 is $6 below the workbook. Absolute differences total $68.50.
2. Open **Invalid**. AB-1044 has no rate. Ask the workbook owner for it instead of treating the blank as zero.
3. Download the sample, set that rate to 12 and import again. Six rows should now match. Export the filtered view to share exceptions. The four summary figures always cover the entire batch.

### Run locally

Use Node.js 22 or 24. Run `npm ci`, `npm test`, then `npm start`. Visit http://127.0.0.1:3000. The Node server accepts raw UTF-8 CSV at POST /api/reconcile and returns JSON with money in cents and rates in basis points. The initial sample runs in React. Imports use the API locally and the same rules in-browser on Pages. No database or external service is required. Refresh clears the batch.

### Support notes

Use the exact header `policy,broker,premium,rate,legacy`. Limit imports to 1,000 records and 250 KB. Use unique uppercase IDs, positive premiums, rates from 0 through 100 and nonnegative reported commissions. Numeric fields accept up to nine whole digits and two decimals without currency symbols or separators. Invalid rows are excluded from variance. A rejected file leaves the previous batch visible. Export is a review report, not a round-trip input.

Commission.bas is a synthetic Excel VBA reference. Import the module in a test workbook and compare =Commission(C2,D2) with calculated values on valid rows. The JavaScript implementation uses integer cents and basis points with half-up rounding. Tests cover expected examples and API parity. Excel itself is outside CI. Before a real migration, confirm rounding, cancellations and exceptions with the workbook owner and run both systems in parallel. Keep the workbook authoritative until differences are explained.

Pushes to main test and build the static site before deployment. For a regression, revert the offending change and rerun the workflow. This prototype has no authentication or durable audit log.
