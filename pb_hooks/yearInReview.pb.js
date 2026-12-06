/// <reference path="../pb_data/types.d.ts" />

routerAdd("GET", "/api/year-in-review", (e) => {
  let user = e.auth;
  if (!user) {
    return e.json(401, { error: "Unauthorized" });
  }

  const from = "2026-01-01T00:00:00Z";
  const to = "2026-12-31T23:59:59Z";
  const inRangeOnly = `(created >= {:from}) AND (created <= {:to})`;
  const inRange = `AND ${inRangeOnly}`;

  // global stats
  const globalCompleteMinis = $app.countRecords("leaderboard", $dbx.exp("type=\"mini\" " + inRange, { from, to }));
  const globalCompleteMidis = $app.countRecords("leaderboard", $dbx.exp("type=\"midi\" " + inRange, { from, to }));
  const globalCompleteDailies = $app.countRecords("leaderboard", $dbx.exp("type=\"daily\" " + inRange, { from, to }));
  const globalCompleteConnections = $app.countRecords("connections_leaderboard", $dbx.exp(inRangeOnly, { from, to }));
  const globalCompleteWordles = $app.countRecords("wordle_leaderboard", $dbx.exp(inRangeOnly, { from, to }));
  const globalCompleteBrackets = $app.countRecords("brackets_leaderboard", $dbx.exp(inRangeOnly, { from, to }));
  const globalCompleteCryptics = $app.countRecords("cryptic_leaderboard", $dbx.exp(inRangeOnly, { from, to }));
  const globalCompleteStrands = $app.countRecords("strands_leaderboard", $dbx.exp(inRangeOnly, { from, to }));
  const globalTotalCrosswordTime = new DynamicModel({
    total: 0
  })
  $app.db().newQuery("SELECT SUM(time) total FROM `puzzle_state` WHERE " + inRangeOnly).bind({from, to}).one(globalTotalCrosswordTime);

  // user stats
  const userCompleteMinis = $app.countRecords("leaderboard", $dbx.exp("type=\"mini\" AND user={:userId} " + inRange, { from, to, userId: user.id }));
  const userCompleteMidis = $app.countRecords("leaderboard", $dbx.exp("type=\"midi\" AND user={:userId} " + inRange, { from, to, userId: user.id }));
  const userCompleteDailies = $app.countRecords("leaderboard", $dbx.exp("type=\"daily\" AND user={:userId} " + inRange, { from, to, userId: user.id }));
  const userCompleteConnections = $app.countRecords("connections_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteWordles = $app.countRecords("wordle_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteBrackets = $app.countRecords("brackets_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteCryptics = $app.countRecords("cryptic_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteStrands = $app.countRecords("strands_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));

  const userActivityRecords = arrayOf(new DynamicModel({
    created: ""
  }));
  $app.db().newQuery(`
    SELECT created FROM brackets_state WHERE user={:userId} AND created >= {:activityFrom} AND created < {:activityTo}
    UNION ALL SELECT created FROM connections_state WHERE user={:userId} AND created >= {:activityFrom} AND created < {:activityTo}
    UNION ALL SELECT created FROM cryptic_state WHERE user={:userId} AND created >= {:activityFrom} AND created < {:activityTo}
    UNION ALL SELECT created FROM puzzle_state WHERE user={:userId} AND created >= {:activityFrom} AND created < {:activityTo}
    UNION ALL SELECT created FROM strands_state WHERE user={:userId} AND created >= {:activityFrom} AND created < {:activityTo}
    UNION ALL SELECT created FROM wordle_state WHERE user={:userId} AND created >= {:activityFrom} AND created < {:activityTo}
  `).bind({
    userId: user.id,
    activityFrom: "2025-12-31T00:00:00Z",
    activityTo: "2027-01-02T00:00:00Z"
  }).all(userActivityRecords);

  const dstStarts = new Date("2026-03-08T07:00:00Z");
  const dstEnds = new Date("2026-11-01T06:00:00Z");
  const userActiveDays = [...new Set(userActivityRecords.map(({ created }) => {
    const timestamp = new Date(created);
    const offset = timestamp >= dstStarts && timestamp < dstEnds ? -4 : -5;
    const easternDate = new Date(timestamp.getTime() + offset * 60 * 60 * 1000);
    if (easternDate.getUTCFullYear() !== 2026) {
      return null;
    }

    const month = String(easternDate.getUTCMonth() + 1).padStart(2, "0");
    const day = String(easternDate.getUTCDate()).padStart(2, "0");
    return `2026-${month}-${day}`;
  }).filter(Boolean))].sort();

  let userLongestActivityStreak = 0;
  let currentActivityStreak = 0;
  let previousActiveDay = null;
  for (const activeDay of userActiveDays) {
    const activeDayTimestamp = Date.parse(`${activeDay}T00:00:00Z`);
    const previousDayTimestamp = previousActiveDay ? Date.parse(`${previousActiveDay}T00:00:00Z`) : null;
    currentActivityStreak = activeDayTimestamp - previousDayTimestamp === 24 * 60 * 60 * 1000
      ? currentActivityStreak + 1
      : 1;
    userLongestActivityStreak = Math.max(userLongestActivityStreak, currentActivityStreak);
    previousActiveDay = activeDay;
  }

  const userIncompleteCrosswords = $app.countRecords("puzzle_state", $dbx.exp("user={:userId} AND complete=false " + inRange, { from, to, userId: user.id }));
  const userCompleteCrosswords = $app.countRecords("puzzle_state", $dbx.exp("user={:userId} AND complete=true " + inRange, { from, to, userId: user.id }));
  const userTotalCrosswordTime = new DynamicModel({
    total: 0
  })
  $app.db().newQuery("SELECT COALESCE(SUM(time), 0) total FROM `puzzle_state` WHERE user={:userId} " + inRange).bind({from, to, userId: user.id}).one(userTotalCrosswordTime);

  const userCrosswordCompletionPercentile = new DynamicModel({
    percentile: -0
  });
  $app.db().newQuery(`
    WITH user_completions AS (
      SELECT user, COUNT(*) AS completion_count
      FROM leaderboard
      WHERE ${inRangeOnly} AND user IS NOT NULL
      GROUP BY user
    )
    SELECT COALESCE(
      100.0 * SUM(CASE WHEN completion_count <= COALESCE(
        (SELECT completion_count FROM user_completions WHERE user={:userId}), 0
      ) THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0),
      0
    ) percentile
    FROM user_completions
  `).bind({ from, to, userId: user.id }).one(userCrosswordCompletionPercentile);

  let userFirstCrossword = new DynamicModel({
    puzzle_id: "",
    time: 0,
    created: ""
  });
  try {
    $app.db().newQuery("SELECT created, puzzle_id, time FROM leaderboard WHERE user={:userId} " + inRange + " ORDER BY created LIMIT 1").bind({ from, to, userId: user.id }).one(userFirstCrossword);
  } catch {
    userFirstCrossword = null;
  }

  const response = {
    globalCompleteMinis,
    globalCompleteMidis,
    globalCompleteDailies,
    globalCompleteConnections,
    globalCompleteWordles,
    globalCompleteBrackets,
    globalCompleteCryptics,
    globalCompleteStrands,
    globalTotalCrosswordTime: globalTotalCrosswordTime.total,
    userCompleteMinis,
    userCompleteMidis,
    userCompleteDailies,
    userCompleteConnections,
    userCompleteWordles,
    userCompleteBrackets,
    userCompleteCryptics,
    userCompleteStrands,
    userActiveDays,
    userLongestActivityStreak,
    userIncompleteCrosswords,
    userCompleteCrosswords,
    userTotalCrosswordTime: userTotalCrosswordTime.total,
    userCrosswordCompletionPercentile: userCrosswordCompletionPercentile.percentile,
    userFirstCrossword
  };

  return e.json(200, response);
});
