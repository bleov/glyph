/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2751505082")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_s87lih5azg` ON `strands_leaderboard` (\n  `user`,\n  `puzzle_id`\n)",
      "CREATE INDEX `idx_wn4oajq26k` ON `strands_leaderboard` (\n  `user`,\n  `created`\n)"
    ]
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2751505082")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_s87lih5azg` ON `strands_leaderboard` (\n  `user`,\n  `puzzle_id`\n)"
    ]
  }, collection)

  return app.save(collection)
})
