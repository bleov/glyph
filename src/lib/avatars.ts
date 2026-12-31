import { Avatar, Style } from "@dicebear/core";
import thumbs from "@dicebear/styles/thumbs.json" with { type: "json" };

const thumbsStyle = new Style(thumbs);

export function getDefaultAvatar(username: string): string {
  const avatar = new Avatar(thumbsStyle, {
    seed: username,
    backgroundColor: ["#0a5b83"],
    shapeColor: ["#1c799f"]
  });

  return avatar.toDataUri();
}
