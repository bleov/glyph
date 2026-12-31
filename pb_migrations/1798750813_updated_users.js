/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update collection data
  unmarshal({
    "oauth2": {
      "enabled": true,
      "mappedFields": {
        "avatarURL": "avatar",
        "username": "username"
      }
    }
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update collection data
  unmarshal({
    "oauth2": {
      "enabled": false,
      "mappedFields": {
        "avatarURL": "",
        "username": ""
      }
    }
  }, collection)

  return app.save(collection)
})
