#!/bin/bash
# Refresh GitHub numbers: `bash scripts/github.sh && npm run build`. Needs `gh` signed in as SuhailFatani.
set -e
cd "$(dirname "$0")/.."
SINCE=$(date -v-1y +%Y-%m-%d 2>/dev/null || date -d '1 year ago' +%Y-%m-%d)
CAL=$(gh api graphql -f query='query{viewer{contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}' --jq '.data.viewer.contributionsCollection.contributionCalendar')
PRS=$(gh api -X GET search/issues -f q="author:SuhailFatani is:pr created:>=$SINCE" --jq .total_count)
MERGED=$(gh api -X GET search/issues -f q="author:SuhailFatani is:pr is:merged merged:>=$SINCE" --jq .total_count)
node -e '
const cal = JSON.parse(process.argv[1]);
const out = { updated: new Date().toISOString().slice(0,10), total: cal.totalContributions, prs: +process.argv[2], merged: +process.argv[3],
  days: cal.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount, ["NONE","FIRST_QUARTILE","SECOND_QUARTILE","THIRD_QUARTILE","FOURTH_QUARTILE"].indexOf(d.contributionLevel)])) };
require("fs").writeFileSync("data/github.json", JSON.stringify(out));
console.log("github.json:", out.total, "contributions,", out.prs, "PRs,", out.merged, "merged");
' "$CAL" "$PRS" "$MERGED"
