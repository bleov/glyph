/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2318666520")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_3HoPzmpNuo` ON `connections_leaderboard` (\n  `user`,\n  `puzzle_id`\n)",
      "CREATE INDEX `idx_or4w87ke8k` ON `connections_leaderboard` (\n  `user`,\n  `created`\n)"
    ]
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2318666520")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_3HoPzmpNuo` ON `connections_leaderboard` (\n  `user`,\n  `puzzle_id`\n)"
    ]
  }, collection)

  return app.save(collection)
})
