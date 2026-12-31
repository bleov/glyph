/// <reference path="../pb_data/types.d.ts" />
function updateAverageRatingsView(app, puzzleIdColumn, useTextField, changeField) {
  const collection = app.findCollectionByNameOrId("pbc_3700094976")

  if (changeField) {
    if (useTextField) {
      collection.fields.removeById("_clone_q9lm")
      collection.fields.addAt(1, new Field({
        "hidden": false,
        "id": "text1798388365",
        "max": 15,
        "min": 0,
        "name": "puzzle_id",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "text"
      }))
    } else {
      collection.fields.removeById("text1798388365")
      collection.fields.addAt(1, new Field({
        "hidden": false,
        "id": "_clone_q9lm",
        "max": null,
        "min": null,
        "name": "puzzle_id",
        "onlyInt": false,
        "presentable": false,
        "required": false,
        "system": false,
        "type": "number"
      }))
    }
  }

  unmarshal({
    "viewQuery": `SELECT (ROW_NUMBER() OVER()) as id, ${puzzleIdColumn} AS puzzle_id, AVG(rating) as rating, COUNT(rating) as count
FROM ratings
GROUP BY ${puzzleIdColumn}`
  }, collection)

  return app.save(collection)
}

function updateCustomPuzzleDataView(app, fromColumn, toColumn) {
  const collection = app.findCollectionByNameOrId("pbc_1889871825")
  unmarshal({
    "viewQuery": collection.viewQuery.replaceAll(fromColumn, toColumn)
  }, collection)

  return app.save(collection)
}

migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_1608874019")

  // Add a temporary text field so existing values can be copied before changing the field type.
  collection.fields.addAt(5, new Field({
    "hidden": false,
    "id": "text1798388364",
    "max": 0,
    "min": 0,
    "name": "puzzle_id_text",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "text"
  }))

  app.save(collection)

  app.db().newQuery(`
    UPDATE ratings
    SET puzzle_id_text = CAST(puzzle_id AS TEXT)
  `).execute()

  const invalidValues = new DynamicModel({ count: 0 })
  app.db().newQuery(`
    SELECT COUNT(*) AS count
    FROM ratings
    WHERE puzzle_id_text IS NULL OR length(puzzle_id_text) > 15
  `).one(invalidValues)

  if (invalidValues.count > 0) {
    throw new Error("Cannot migrate ratings.puzzle_id: values must be present and no longer than 15 characters.")
  }

  updateAverageRatingsView(app, "ratings.puzzle_id_text", true, true)
  updateCustomPuzzleDataView(app, "ratings.puzzle_id", "ratings.puzzle_id_text")

  collection.fields.removeById("number3649136658")

  // Rename the copied field into place.
  collection.fields.addAt(1, new Field({
    "hidden": false,
    "id": "text1798388364",
    "max": 15,
    "min": 0,
    "name": "puzzle_id",
    "presentable": false,
    "required": true,
    "system": false,
    "type": "text"
  }))

  app.save(collection)

  updateAverageRatingsView(app, "ratings.puzzle_id", true, false)
  return updateCustomPuzzleDataView(app, "ratings.puzzle_id_text", "ratings.puzzle_id")
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_1608874019")

  const invalidValues = new DynamicModel({ count: 0 })
  app.db().newQuery(`
    SELECT COUNT(*) AS count
    FROM ratings
    WHERE puzzle_id = '' OR puzzle_id GLOB '*[^0-9]*'
  `).one(invalidValues)

  if (invalidValues.count > 0) {
    throw new Error("Cannot roll back ratings.puzzle_id: values must be numeric integers.")
  }

  // Add a temporary number field so values can be copied before restoring the original type.
  collection.fields.addAt(5, new Field({
    "hidden": false,
    "id": "number3649136658",
    "max": null,
    "min": null,
    "name": "puzzle_id_number",
    "onlyInt": false,
    "presentable": false,
    "required": false,
    "system": false,
    "type": "number"
  }))

  app.save(collection)

  app.db().newQuery(`
    UPDATE ratings
    SET puzzle_id_number = CAST(puzzle_id AS REAL)
  `).execute()

  updateAverageRatingsView(app, "ratings.puzzle_id_number", false, true)
  updateCustomPuzzleDataView(app, "ratings.puzzle_id", "ratings.puzzle_id_number")

  collection.fields.removeById("text1798388364")

  // Rename the copied field into place.
  collection.fields.addAt(1, new Field({
    "hidden": false,
    "id": "number3649136658",
    "max": null,
    "min": null,
    "name": "puzzle_id",
    "onlyInt": false,
    "presentable": false,
    "required": false,
    "system": false,
    "type": "number"
  }))

  app.save(collection)

  updateAverageRatingsView(app, "ratings.puzzle_id", false, false)
  return updateCustomPuzzleDataView(app, "ratings.puzzle_id_number", "ratings.puzzle_id")
})
