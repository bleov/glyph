/// <reference path="../pb_data/types.d.ts" />

routerAdd("GET", "/api/year-in-review", (e) => {
  return e.json(410, { error: "Not available" });

  let user = e.auth;
  if (!user) {
    return e.json(401, { error: "Unauthorized" });
  }

  const from = "2026-01-01T00:00:00Z";
  const to = "2026-12-31T23:59:59Z";
  const inRangeOnly = `(created >= {:from}) AND (created <= {:to})`;
  const inRange = `AND ${inRangeOnly}`;
  const dstStarts = "2026-03-08T07:00:00Z";
  const dstEnds = "2026-11-01T06:00:00Z";

  // global stats
  const globalMostPopularGame = new DynamicModel({
    name: "",
    completions: 0
  });
  $app.db().newQuery(`
    SELECT name, completions FROM (
      SELECT
        CASE type
          WHEN 'mini' THEN 'The Mini'
          WHEN 'midi' THEN 'The Midi'
          WHEN 'daily' THEN 'The Daily'
        END name,
        COUNT(*) completions,
        CASE type
          WHEN 'mini' THEN 0
          WHEN 'midi' THEN 1
          WHEN 'daily' THEN 2
        END priority
      FROM leaderboard
      WHERE type IN ('mini', 'midi', 'daily') AND ${inRangeOnly}
      GROUP BY type
      UNION ALL SELECT 'Connections', COUNT(*), 3 FROM connections_leaderboard WHERE ${inRangeOnly}
      UNION ALL SELECT 'Wordle', COUNT(*), 4 FROM wordle_leaderboard WHERE ${inRangeOnly}
      UNION ALL SELECT 'Strands', COUNT(*), 5 FROM strands_leaderboard WHERE ${inRangeOnly}
      UNION ALL SELECT 'Minute Cryptic', COUNT(*), 6 FROM cryptic_leaderboard WHERE ${inRangeOnly}
      UNION ALL SELECT 'Bracket City', COUNT(*), 7 FROM brackets_leaderboard WHERE ${inRangeOnly}
    )
    ORDER BY completions DESC, priority ASC
    LIMIT 1
  `).bind({ from, to }).one(globalMostPopularGame);

  const globalTotalCrosswordTime = new DynamicModel({
    total: 0
  })
  $app.db().newQuery("SELECT SUM(time) total FROM `puzzle_state` WHERE " + inRangeOnly).bind({from, to}).one(globalTotalCrosswordTime);

  // user stats
  const userSolveTimes = new DynamicModel({
    before10AM: 0,
    midday: 0,
    after6PM: 0
  });
  $app.db().newQuery(`
    WITH leaderboard_creations AS (
      SELECT created FROM leaderboard WHERE user={:userId} AND ${inRangeOnly}
      UNION ALL SELECT created FROM connections_leaderboard WHERE user={:userId} AND ${inRangeOnly}
      UNION ALL SELECT created FROM wordle_leaderboard WHERE user={:userId} AND ${inRangeOnly}
      UNION ALL SELECT created FROM strands_leaderboard WHERE user={:userId} AND ${inRangeOnly}
      UNION ALL SELECT created FROM cryptic_leaderboard WHERE user={:userId} AND ${inRangeOnly}
      UNION ALL SELECT created FROM brackets_leaderboard WHERE user={:userId} AND ${inRangeOnly}
    ),
    eastern_hours AS (
      SELECT CAST(strftime('%H', created, CASE
        WHEN created >= {:dstStarts} AND created < {:dstEnds} THEN '-4 hours'
        ELSE '-5 hours'
      END) AS INTEGER) AS hour
      FROM leaderboard_creations
    )
    SELECT
      COALESCE(SUM(CASE WHEN hour < 10 THEN 1 ELSE 0 END), 0) AS before10AM,
      COALESCE(SUM(CASE WHEN hour >= 10 AND hour < 18 THEN 1 ELSE 0 END), 0) AS midday,
      COALESCE(SUM(CASE WHEN hour >= 18 THEN 1 ELSE 0 END), 0) AS after6PM
    FROM eastern_hours
  `).bind({ userId: user.id, from, to, dstStarts, dstEnds }).one(userSolveTimes);

  const userCompleteMinis = $app.countRecords("leaderboard", $dbx.exp("type=\"mini\" AND user={:userId} " + inRange, { from, to, userId: user.id }));
  const userCompleteMidis = $app.countRecords("leaderboard", $dbx.exp("type=\"midi\" AND user={:userId} " + inRange, { from, to, userId: user.id }));
  const userCompleteDailies = $app.countRecords("leaderboard", $dbx.exp("type=\"daily\" AND user={:userId} " + inRange, { from, to, userId: user.id }));
  const userCompleteConnections = $app.countRecords("connections_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteWordles = $app.countRecords("wordle_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteBrackets = $app.countRecords("brackets_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteCryptics = $app.countRecords("cryptic_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));
  const userCompleteStrands = $app.countRecords("strands_leaderboard", $dbx.exp("user={:userId}", { from, to, userId: user.id }));

  const userTriedAllGames = new DynamicModel({
    value: false
  });
  $app.db().newQuery(`
    SELECT
      EXISTS(SELECT 1 FROM puzzle_state state JOIN archive ON archive.mini_id=state.puzzle_id WHERE state.user={:userId})
      AND EXISTS(SELECT 1 FROM puzzle_state state JOIN archive ON archive.midi_id=state.puzzle_id WHERE state.user={:userId})
      AND EXISTS(SELECT 1 FROM puzzle_state state JOIN archive ON archive.daily_id=state.puzzle_id WHERE state.user={:userId})
      AND EXISTS(SELECT 1 FROM connections_state WHERE user={:userId})
      AND EXISTS(SELECT 1 FROM wordle_state WHERE user={:userId})
      AND EXISTS(SELECT 1 FROM strands_state WHERE user={:userId})
      AND EXISTS(SELECT 1 FROM cryptic_state WHERE user={:userId})
      AND EXISTS(SELECT 1 FROM brackets_state WHERE user={:userId})
      AS value
  `).bind({ userId: user.id }).one(userTriedAllGames);

  const userArchivePuzzlesSolved = new DynamicModel({
    total: 0
  });
  $app.db().newQuery(`
    WITH archive_completions AS (
      SELECT leaderboard.created, archive.publication_date AS puzzle_date
      FROM leaderboard
      LEFT JOIN archive ON
        (leaderboard.type='mini' AND archive.mini_id=leaderboard.puzzle_id)
        OR (leaderboard.type='midi' AND archive.midi_id=leaderboard.puzzle_id)
        OR (leaderboard.type='daily' AND archive.daily_id=leaderboard.puzzle_id)
      WHERE leaderboard.user={:userId} AND leaderboard.created >= {:from} AND leaderboard.created <= {:to}
        AND archive.id IS NOT NULL
      UNION ALL
      SELECT created, puzzle_date FROM connections_leaderboard
      WHERE user={:userId} AND created >= {:from} AND created <= {:to} AND puzzle_date IS NOT NULL
      UNION ALL
      SELECT created, puzzle_date FROM wordle_leaderboard
      WHERE user={:userId} AND created >= {:from} AND created <= {:to} AND puzzle_date IS NOT NULL
      UNION ALL
      SELECT created, puzzle_date FROM strands_leaderboard
      WHERE user={:userId} AND created >= {:from} AND created <= {:to} AND puzzle_date IS NOT NULL
      UNION ALL
      SELECT created, puzzle_date FROM cryptic_leaderboard
      WHERE user={:userId} AND created >= {:from} AND created <= {:to} AND puzzle_date IS NOT NULL
      UNION ALL
      SELECT created, puzzle_date FROM brackets_leaderboard
      WHERE user={:userId} AND created >= {:from} AND created <= {:to} AND puzzle_date IS NOT NULL
    )
    SELECT COUNT(*) total
    FROM archive_completions
    WHERE date(puzzle_date) != date(created, CASE
      WHEN created >= {:dstStarts} AND created < {:dstEnds} THEN '-4 hours'
      ELSE '-5 hours'
    END)
  `).bind({
    userId: user.id,
    from,
    to,
    dstStarts,
    dstEnds
  }).one(userArchivePuzzlesSolved);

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

  const userActiveDays = [...new Set(userActivityRecords.map(({ created }) => {
    const timestamp = new Date(created);
    const offset = timestamp >= new Date(dstStarts) && timestamp < new Date(dstEnds) ? -4 : -5;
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

  const userCompleteCrosswords = $app.countRecords("puzzle_state", $dbx.exp("user={:userId} AND complete=true " + inRange, { from, to, userId: user.id }));
  const userFastestCrosswordTime = new DynamicModel({
    time: -1
  });
  $app.db().newQuery(`
    SELECT COALESCE(MIN(time), -1) time
    FROM leaderboard
    WHERE user={:userId} AND (type="mini" OR type ="midi" OR type="daily") AND ${inRangeOnly}
  `).bind({ from, to, userId: user.id }).one(userFastestCrosswordTime);
  const userCustomPuzzlesCreated = $app.countRecords(
    "custom_puzzles",
    $dbx.exp("author={:userId} AND " + inRangeOnly, { from, to, userId: user.id })
  );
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

  const response = {
    globalMostPopularGame,
    globalTotalCrosswordTime: globalTotalCrosswordTime.total,
    userSolveTimes,
    userCompleteMinis,
    userCompleteMidis,
    userCompleteDailies,
    userCompleteConnections,
    userCompleteWordles,
    userCompleteBrackets,
    userCompleteCryptics,
    userCompleteStrands,
    userTriedAllGames: userTriedAllGames.value,
    userArchivePuzzlesSolved: userArchivePuzzlesSolved.total,
    userActiveDays,
    userLongestActivityStreak,
    userCompleteCrosswords,
    userFastestCrosswordTime: userFastestCrosswordTime.time,
    userCustomPuzzlesCreated,
    userTotalCrosswordTime: userTotalCrosswordTime.total,
    userCrosswordCompletionPercentile: userCrosswordCompletionPercentile.percentile,
  };

  return e.json(200, response);
});
