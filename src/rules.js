import Papa from "papaparse";
export const sample = `policy,broker,premium,rate,legacy
AB-1042,Aspen West,24500,12.5,3000
AB-1043,Prairie North,18600,10,1860
AB-1044,Stone Creek,7250,,870
AB-1045,Cedar Hill,8500,15,1275
AB-1046,Aspen West,15100,12,1812
AB-1047,Summit Lane,11240,10,1130
AB-1048,Stone Creek,9680,15,1452
AB-1049,Cedar Hill,6300,10,630`;
function units(s) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
  const [whole, part = ""] = s.split(".");
  return Number(whole + part.padEnd(2, "0"));
}
export function reconcile(csv) {
  if (typeof csv !== "string" || csv.length > 250000)
    throw Error("Use a CSV under 250,000 characters.");
  const { data, errors } = Papa.parse(csv, {
    skipEmptyLines: "greedy",
    delimiter: ",",
    transform: (v) => v.trim(),
  });
  if (
    errors.length ||
    JSON.stringify(data.shift()) !==
      JSON.stringify(sample.split("\n")[0].split(",")) ||
    !data.length ||
    data.length > 1000 ||
    data.some((r) => r.length !== 5)
  )
    throw Error("Use the sample headers and five columns for 1–1,000 records.");
  const counts = new Map();
  for (const [id] of data) counts.set(id, (counts.get(id) || 0) + 1);
  return data.map(([policy, broker, p, r, l], i) => {
    const premium = units(p),
      rate = units(r),
      legacy = units(l);
    const issue = !/^[A-Z0-9-]{1,24}$/.test(policy)
      ? "Check the policy ID."
      : counts.get(policy) > 1
        ? "Duplicate policy ID. Check both rows."
        : !broker
          ? "Enter a broker."
          : !premium
            ? "Enter a positive premium."
            : rate === null || rate > 10000
              ? "Enter a commission rate from 0 to 100%."
              : legacy === null
                ? "Check the spreadsheet commission."
                : "";
    // cents times basis points, rounded half up
    const expected = issue ? null : Math.floor((premium * rate + 5000) / 10000);
    const delta = issue ? null : expected - legacy;
    return {
      row: i + 2,
      policy,
      broker,
      premium,
      rate,
      legacy,
      expected,
      delta,
      status: issue ? "Invalid" : delta ? "Variance" : "Matched",
      issue,
    };
  });
}
