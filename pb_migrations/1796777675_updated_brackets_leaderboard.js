/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_406208636")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_l1ypsys2umscx` ON `brackets_leaderboard` (\n  `user`,\n  `puzzle_id`\n)",
      "CREATE INDEX `idx_jhz0tgn1rk` ON `brackets_leaderboard` (\n  `user`,\n  `created`\n)"
    ]
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_406208636")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_l1ypsys2umscx` ON `brackets_leaderboard` (\n  `user`,\n  `puzzle_id`\n)"
    ]
  }, collection)

  return app.save(collection)
})
