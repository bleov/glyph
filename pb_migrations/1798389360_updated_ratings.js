/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_1608874019")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_p9IzZLdQQL` ON `ratings` (\n  `rating`,\n  `puzzle_id`\n)",
      "CREATE INDEX `idx_2hu7q8lj35` ON `ratings` (`puzzle_id`)"
    ]
  }, collection)

  // update field
  collection.fields.addAt(1, new Field({
    "autogeneratePattern": "",
    "help": "",
    "hidden": false,
    "id": "text1798388364",
    "max": 36,
    "min": 0,
    "name": "puzzle_id",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": true,
    "system": false,
    "type": "text"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_1608874019")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_p9IzZLdQQL` ON `ratings` (\n  `rating`,\n  `puzzle_id`\n)"
    ]
  }, collection)

  // update field
  collection.fields.addAt(1, new Field({
    "autogeneratePattern": "",
    "help": "",
    "hidden": false,
    "id": "text1798388364",
    "max": 15,
    "min": 0,
    "name": "puzzle_id",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": true,
    "system": false,
    "type": "text"
  }))

  return app.save(collection)
})
