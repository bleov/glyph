/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_1152328310")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_QO0HC094Bm` ON `archive` (`publication_date`)",
      "CREATE INDEX `idx_xz9o3pfc0z` ON `archive` (`mini_id`)",
      "CREATE INDEX `idx_lvaglmp8fb` ON `archive` (`midi_id`)",
      "CREATE INDEX `idx_taxh6p0ji2` ON `archive` (`connections_id`)",
      "CREATE INDEX `idx_jxkm667be0` ON `archive` (`wordle_id`)",
      "CREATE INDEX `idx_u1mk1mrmup` ON `archive` (`strands_id`)",
      "CREATE INDEX `idx_kgv0476089` ON `archive` (`cryptic_id`)",
      "CREATE INDEX `idx_kszow4k3xn` ON `archive` (`brackets_id`)"
    ]
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_1152328310")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_QO0HC094Bm` ON `archive` (`publication_date`)",
      "CREATE INDEX `idx_c7v9wzr8p3` ON `archive` (\n  `mini_id`,\n  `daily_id`,\n  `midi_id`,\n  `connections_id`,\n  `wordle_id`,\n  `publication_date`,\n  `strands_id`,\n  `cryptic_id`,\n  `brackets_id`\n)"
    ]
  }, collection)

  return app.save(collection)
})
