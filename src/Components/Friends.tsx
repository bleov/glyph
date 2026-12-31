import { useEffect, useMemo, useState } from "react";
import { ButtonGroup, IconButton, Modal, useDialog } from "rsuite";
import { Button, Form, HStack, VStack, List, Text, PinInput, Avatar } from "rsuite";
import { pb } from "../main";

import "../css/Friends.css";
import { getDefaultAvatar } from "../lib/avatars";
import { ArrowLeftIcon, ChartNoAxesColumnIcon, HashIcon, MenuIcon, UserPlusIcon, UserSearchIcon, UsersIcon, UserXIcon } from "lucide-react";
import { Menu, MenuItem } from "@szhsin/react-menu";
import { Stats } from "@/Components/Stats";
import Nudge from "./Nudge";
import ProfileCard from "./ProfileCard";
import posthog from "posthog-js";
import type { UsersRecord } from "@/lib/pb-types";
import events from "@/lib/events";

const pages = ["main", "list", "code", "mutual"] as const;

function FriendListEntry({
  friend,
  setFriends,
  setFriendsLoading
}: {
  friend: UsersRecord;
  setFriends: (friends: UsersRecord[]) => void;
  setFriendsLoading: (loading: boolean) => void;
}) {
  const defaultAvatar = useMemo(() => getDefaultAvatar(friend.username), []);
  const dialog = useDialog();

  const [statsOpen, setStatsOpen] = useState(false);

  async function remove() {
    if (!pb.authStore.isValid || !pb.authStore.record) return;
    if (
      !(await dialog.confirm(
        `Are you sure you want to remove ${friend.username} from your friends? You may need their friend code to add them back.`,
        { title: "Confirm" }
      ))
    ) {
      return;
    }
    await pb.collection("users").update(pb.authStore.record.id, {
      "friends-": [friend.id]
    });
    await fetchFriends(setFriends, setFriendsLoading);
  }

  return (
    <>
      <List.Item key={friend.id}>
        <HStack justifyContent="space-between" spacing={10}>
          <Avatar src={defaultAvatar} minWidth={25} width={25} height={25} />
          <Text className="friend-list-name" title={friend.username}>
            {friend.username}
          </Text>
          <Text className="friend-list-code" muted>
            {friend.friend_code}
          </Text>
          <Menu
            transition
            menuButton={
              <Button className="friend-list-remove" size="xs">
                <MenuIcon />
              </Button>
            }
          >
            <MenuItem onClick={remove}>
              <UserXIcon /> Remove Friend
            </MenuItem>
            <MenuItem
              onClick={() => {
                setStatsOpen(true);
              }}
            >
              <ChartNoAxesColumnIcon /> Stats
            </MenuItem>
          </Menu>
        </HStack>
      </List.Item>
      <Stats open={statsOpen} setOpen={setStatsOpen} type="mini" user={friend} />
    </>
  );
}

async function fetchFriends(setFriends: (friends: UsersRecord[]) => void, setFriendsLoading: (loading: boolean) => void) {
  if (!pb.authStore.isValid || !pb.authStore.record?.id) return;
  try {
    const friends: UsersRecord[] = await pb.collection("users").getFullList({
      fields: "id,username,friend_code,avatar",
      sort: "username:lower",
      filter: pb.filter("id != {:userId}", {
        userId: pb.authStore.record.id
      })
    });
    setFriends(friends);
    setFriendsLoading(false);
  } catch (err) {
    console.error(err);
  }
}

function FriendsList() {
  const [friends, setFriends] = useState<UsersRecord[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);

  useEffect(() => {
    fetchFriends(setFriends, setFriendsLoading);
  }, []);

  return (
    <VStack spacing={10} alignItems={"center"}>
      {friends.length > 0 && (
        <List bordered={friends.length > 0} className="friends-list" hover>
          {friends.map((friend) => {
            return <FriendListEntry key={friend.id} friend={friend} setFriends={setFriends} setFriendsLoading={setFriendsLoading} />;
          })}
        </List>
      )}
      {friends.length === 0 && !friendsLoading && (
        <Nudge
          title="Add Friends to Compete"
          body="You haven't added any friends yet. You'll need to exchange friend codes to add your first friend."
          width={"100%"}
          color="var(--rs-violet-500)"
          className="icon-bg friends-nudge"
        />
      )}
    </VStack>
  );
}

function FriendCode() {
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <Form
      className="add-friend-form"
      onSubmit={async (e) => {
        if (!e || !e.code || e.code.length < 6) return;
        setLoading(true);
        try {
          if (!pb.authStore.isValid || !pb.authStore.record?.id) return;
          const response = await pb.send("/api/friends/from_code/" + e.code, {
            method: "GET"
          });
          if (response.id) {
            if (response.id === pb.authStore.record?.id) {
              setResult("You can't add yourself as a friend");
              return;
            }
            await pb.collection("users").update(pb.authStore.record.id, {
              "friends+": [response.id]
            });
            posthog.capture("add_by_friend_code");
            events.capture("add_friend_code");
            setResult(`Added ${response.username} as a friend`);
          } else {
            setResult("Invalid friend code");
          }
        } catch (err) {
          console.error(err);
          setResult("An unexpected error occurred");
        } finally {
          setLoading(false);
        }
      }}
    >
      <VStack spacing={10} alignItems={"center"}>
        <VStack spacing={10} alignItems={"center"}>
          <Text>
            Your friend code: <Text weight="bold">{pb.authStore.record?.friend_code}</Text>
          </Text>
          <Form.Group controlId="code">
            <Form.Control className="friend-code-input" name="code" accepter={PinInput} length={6} size="sm" justifyContent={"center"} />
            {result && (
              <Text className="block centered" style={{ marginTop: 5 }}>
                {result}
              </Text>
            )}
          </Form.Group>
          <Button appearance="primary" type="submit" loading={loading}>
            Add Friend
          </Button>
        </VStack>
      </VStack>
    </Form>
  );
}

interface MutualFriend {
  id: string;
  username: string;
  mutual: string[];
}

function MutualPage() {
  const [loading, setLoading] = useState(true);
  const [mutualFriends, setMutualFriends] = useState<MutualFriend[]>([]);
  const [adding, setAdding] = useState<string[]>([]);

  useEffect(() => {
    if (mutualFriends.length === 0) {
      setLoading(true);
      pb.send("/api/friends/mutual", {
        method: "GET"
      })
        .then((response) => {
          if (response.result) {
            setMutualFriends(response.result as MutualFriend[]);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }

    return () => {
      setMutualFriends([]);
    };
  }, []);

  function getMutualText(mutual: string[]) {
    if (mutual.length === 1) {
      return `${mutual[0]}`;
    } else if (mutual.length === 2) {
      return `${mutual[0]}, ${mutual[1]}`;
    } else {
      return `${mutual[0]}, ${mutual[1]}, and ${mutual.length - 2} ${mutual.length - 2 === 1 ? "other" : "others"}`;
    }
  }

  return (
    <VStack spacing={5} alignItems={"center"}>
      {mutualFriends.map((friend) => (
        <ProfileCard
          key={friend.id}
          width={"100%"}
          username={friend.username}
          secondaryText={
            <>
              <UsersIcon /> {getMutualText(friend.mutual)}
            </>
          }
          actions={
            <IconButton
              icon={<UserPlusIcon />}
              loading={adding.includes(friend.id)}
              onClick={() => {
                posthog.capture("add_mutual_friend");
                posthog.capture("add_friend");
                events.capture("add_mutual_friend", { friend: friend.id });
                setAdding((prev) => [...prev, friend.id]);
                pb.collection("users")
                  .update(pb.authStore.record?.id || "", {
                    "friends+": [friend.id]
                  })
                  .then(() => {
                    setAdding((prev) => prev.filter((id) => id !== friend.id));
                    setMutualFriends((prev) => prev.filter((f) => f.id !== friend.id));
                  })
                  .catch((err) => {
                    console.error(err);
                    setAdding((prev) => prev.filter((id) => id !== friend.id));
                  });
              }}
            />
          }
        />
      ))}
      {mutualFriends.length === 0 && !loading && (
        <Nudge
          title="No suggestions found"
          body="People who are friends with two or more of your friends will show up here. Try adding more friends using their friend codes."
          width={"100%"}
          color="var(--rs-violet-500)"
          className="icon-bg friends-nudge"
        />
      )}
    </VStack>
  );
}

function MainPage({ setPage }: { setPage: (page: (typeof pages)[number]) => void }) {
  return (
    <VStack spacing={10} alignItems={"center"}>
      <Nudge
        title="About Friends"
        body="When you add a friend, you'll be able to see their scores on the leaderboard. Added friends will need to add you back if you want them to see your scores."
        width={"100%"}
        color={"var(--rs-violet-500)"}
        className="icon-bg friends-nudge"
      />
      <ButtonGroup vertical block>
        <Button
          startIcon={<UsersIcon />}
          onClick={() => {
            posthog.capture("open_friends_list");
            setPage("list");
          }}
        >
          Friends List
        </Button>
      </ButtonGroup>
      <ButtonGroup vertical block>
        <Button
          startIcon={<UserSearchIcon />}
          onClick={() => {
            posthog.capture("open_friends_of_friends");
            setPage("mutual");
          }}
        >
          Friends of Friends
        </Button>
        <Button
          startIcon={<HashIcon />}
          onClick={() => {
            posthog.capture("open_friend_code");
            setPage("code");
          }}
        >
          Add by Friend Code
        </Button>
      </ButtonGroup>
    </VStack>
  );
}

export default function Friends({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const [page, setPage] = useState<(typeof pages)[number]>("main");

  return (
    <Modal
      centered
      size="xs"
      overflow={false}
      open={open}
      onClose={() => {
        if (page !== "main") {
          setPage("main");
        } else {
          setOpen(false);
        }
      }}
    >
      <VStack spacing={10}>
        <Modal.Header closeButton>
          <Modal.Title>
            <UsersIcon /> Friends
          </Modal.Title>
        </Modal.Header>
        <Modal.Body width={"100%"}>
          {page === "main" && <MainPage setPage={setPage} />}
          {page === "list" && <FriendsList />}
          {page === "code" && <FriendCode />}
          {page === "mutual" && <MutualPage />}
        </Modal.Body>
        {page !== "main" && (
          <Modal.Footer width={"100%"} style={{ justifyContent: "center" }}>
            <Button startIcon={<ArrowLeftIcon />} onClick={() => setPage("main")}>
              Back
            </Button>
          </Modal.Footer>
        )}
      </VStack>
    </Modal>
  );
}
